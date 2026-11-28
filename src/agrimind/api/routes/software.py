"""Public catalog and owner-only software publishing endpoints."""
import hashlib
import io
import re
import secrets
import uuid
import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile, status
from fastapi.responses import FileResponse, RedirectResponse
from pydantic import BaseModel, Field
from PIL import Image, UnidentifiedImageError
from PIL.Image import DecompressionBombError
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from agrimind.core.config import settings
from agrimind.core.security import create_access_token, decode_access_token, verify_password
from agrimind.database.connection import get_db
from agrimind.models.software import SoftwareApplication, SoftwareDownload, SoftwareReview, SoftwareSuggestion, WebsiteVisit
from agrimind.storage import (
    delete_file as delete_cloud_file,
    ensure_storage_capacity,
    is_r2_enabled,
    presigned_file_url,
    upload_bytes,
    upload_file,
)

router = APIRouter(tags=["Software marketplace"])
INSTALLER_EXTENSIONS = {".exe", ".msi", ".zip", ".msix"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_SIZE = 8 * 1024 * 1024


class ReviewSubmission(BaseModel):
    display_name: str = Field(default="Guest", max_length=80)
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=4, max_length=2000)


class SuggestionSubmission(BaseModel):
    title: str = Field(min_length=4, max_length=120)
    details: str = Field(min_length=10, max_length=2000)
    category: Optional[str] = Field(default=None, max_length=80)


class ReviewApproval(BaseModel):
    is_approved: bool


class SuggestionReview(BaseModel):
    status: Literal["new", "considering", "planned", "declined"]


class WebsiteVisitSubmission(BaseModel):
    visitor_session_id: uuid.UUID
    page_path: str = Field(min_length=1, max_length=200)


def _storage_paths() -> tuple[Path, Path]:
    root = Path(settings.SOFTWARE_STORAGE_DIR).resolve()
    installers = root / "installers"
    media = root / "media"
    installers.mkdir(parents=True, exist_ok=True)
    media.mkdir(parents=True, exist_ok=True)
    return installers, media


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    if not slug:
        raise HTTPException(status_code=400, detail="Application name must include letters or numbers")
    return slug[:180]


def _safe_original_name(value: Optional[str], extension: str) -> str:
    raw_name = (value or "download" + extension).replace("\\", "/").split("/")[-1]
    safe_name = re.sub(r"[^A-Za-z0-9._ -]", "", raw_name).strip(" .")
    return (safe_name or "download" + extension)[:240]


async def _save_installer(upload: UploadFile, replacing_key: Optional[str] = None) -> tuple[str, str, int, str]:
    extension = Path((upload.filename or "").lower()).suffix
    if extension not in INSTALLER_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Use an .exe, .msi, .zip, or .msix installer")

    installers, _ = _storage_paths()
    stored_name = f"{uuid.uuid4().hex}{extension}"
    destination = installers / stored_name
    temporary = installers / f"{stored_name}.part"
    digest = hashlib.sha256()
    size = 0
    try:
        with temporary.open("wb") as output:
            while chunk := await upload.read(1024 * 1024):
                size += len(chunk)
                if size > settings.SOFTWARE_MAX_FILE_SIZE:
                    raise HTTPException(status_code=413, detail="Installer exceeds the configured file size limit")
                digest.update(chunk)
                output.write(chunk)
        if size == 0:
            raise HTTPException(status_code=400, detail="The installer file is empty")
        if is_r2_enabled():
            await asyncio.to_thread(ensure_storage_capacity, size, replacing_key)
            await asyncio.to_thread(upload_file, temporary, stored_name, "application/octet-stream")
            temporary.unlink(missing_ok=True)
        else:
            temporary.replace(destination)
    except Exception:
        temporary.unlink(missing_ok=True)
        raise
    finally:
        await upload.close()

    return stored_name, _safe_original_name(upload.filename, extension), size, digest.hexdigest()


async def _save_image(upload: UploadFile, replacing_key: Optional[str] = None) -> str:
    extension = Path((upload.filename or "").lower()).suffix
    if extension not in IMAGE_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Images must be JPG, PNG, or WebP")
    content = await upload.read(MAX_IMAGE_SIZE + 1)
    await upload.close()
    if not content or len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=413, detail="Images must be no larger than 8 MB")
    content_type = "image/jpeg"
    try:
        image = Image.open(io.BytesIO(content))
        if image.format not in {"JPEG", "PNG", "WEBP"}:
            raise HTTPException(status_code=415, detail="Unsupported image format")
        content_type = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}[image.format]
        if image.width * image.height > 40_000_000:
            raise HTTPException(status_code=413, detail="Image dimensions are too large")
        image.verify()
    except (DecompressionBombError, UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="The uploaded image could not be verified")

    name = f"{uuid.uuid4().hex}{extension}"
    if is_r2_enabled():
        await asyncio.to_thread(ensure_storage_capacity, len(content), replacing_key)
        await asyncio.to_thread(upload_bytes, content, name, content_type)
    else:
        _, media = _storage_paths()
        (media / name).write_bytes(content)
    return name


def _delete_stored_file(kind: str, filename: Optional[str]) -> None:
    if not filename:
        return
    if is_r2_enabled():
        delete_cloud_file(filename)
        return
    installers, media = _storage_paths()
    directory = installers if kind == "installer" else media
    (directory / filename).unlink(missing_ok=True)


def _image_content_type(filename: str) -> str:
    extension = Path(filename).suffix.lower()
    return {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    }.get(extension, "application/octet-stream")


def _application_data(application: SoftwareApplication) -> dict:
    return {
        "id": application.id,
        "name": application.name,
        "slug": application.slug,
        "tagline": application.tagline,
        "description": application.description,
        "category": application.category,
        "version": application.version,
        "supported_windows": application.supported_windows,
        "features": application.features or [],
        "changelog": application.changelog,
        "installation_instructions": application.installation_instructions,
        "icon_url": f"/api/applications/media/{application.icon_filename}" if application.icon_filename else None,
        "screenshots": [f"/api/applications/media/{name}" for name in (application.screenshot_filenames or [])],
        "file_name": application.installer_original_name,
        "file_size_bytes": application.installer_size,
        "file_available": bool(application.installer_filename),
        "is_published": application.is_published,
        "download_count": application.download_count,
        "created_at": application.created_at.isoformat() if application.created_at else None,
        "updated_at": application.updated_at.isoformat() if application.updated_at else None,
    }


def _owner_auth_configured() -> bool:
    return bool(
        settings.OWNER_USERNAME
        and settings.OWNER_PASSWORD_HASH
        and len(settings.JWT_SECRET_KEY) >= 32
        and settings.JWT_SECRET_KEY != "your-jwt-secret-key-change-in-production"
    )


def require_owner(authorization: Optional[str] = Header(default=None)) -> str:
    if not _owner_auth_configured():
        raise HTTPException(status_code=503, detail="Owner publishing is not configured")
    scheme, _, token = (authorization or "").partition(" ")
    payload = decode_access_token(token) if scheme.lower() == "bearer" and token else None
    expected_subject = f"geof-owner:{settings.OWNER_USERNAME}"
    if not payload or payload.get("sub") != expected_subject or payload.get("role") != "owner":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Owner sign-in required")
    return expected_subject


@router.post("/admin/login")
def owner_login(username: str = Form(...), password: str = Form(...)):
    if not _owner_auth_configured():
        raise HTTPException(status_code=503, detail="Owner publishing is not configured")
    valid_username = secrets.compare_digest(username, settings.OWNER_USERNAME)
    try:
        valid_password = verify_password(password, settings.OWNER_PASSWORD_HASH)
    except (ValueError, TypeError):
        valid_password = False
    if not (valid_username and valid_password):
        raise HTTPException(status_code=401, detail="Invalid owner credentials")
    token = create_access_token(data={"sub": f"geof-owner:{settings.OWNER_USERNAME}", "role": "owner"})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/applications/categories")
def list_categories(db: Session = Depends(get_db)):
    return [row[0] for row in db.query(SoftwareApplication.category).filter(
        SoftwareApplication.is_published.is_(True)
    ).distinct().order_by(SoftwareApplication.category).all()]


@router.get("/applications")
def list_applications(
    q: Optional[str] = None,
    category: Optional[str] = None,
    sort: str = "newest",
    db: Session = Depends(get_db),
):
    query = db.query(SoftwareApplication).filter(SoftwareApplication.is_published.is_(True))
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter((SoftwareApplication.name.ilike(term)) | (SoftwareApplication.description.ilike(term)))
    if category and category.lower() != "all":
        query = query.filter(SoftwareApplication.category == category)
    ordering = {
        "popular": SoftwareApplication.download_count.desc(),
        "updated": SoftwareApplication.updated_at.desc(),
        "newest": SoftwareApplication.created_at.desc(),
    }.get(sort, SoftwareApplication.created_at.desc())
    return [_application_data(app) for app in query.order_by(ordering).all()]


@router.get("/applications/media/{filename}")
def get_application_media(filename: str):
    if not re.fullmatch(r"[a-f0-9]{32}\.(jpg|jpeg|png|webp)", filename):
        raise HTTPException(status_code=404, detail="Media not found")
    if is_r2_enabled():
        return RedirectResponse(
            presigned_file_url(filename, content_type=_image_content_type(filename)),
            status_code=307,
        )
    _, media = _storage_paths()
    path = media / filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Media not found")
    return FileResponse(path)


@router.get("/applications/{slug}")
def get_application(slug: str, db: Session = Depends(get_db)):
    application = db.query(SoftwareApplication).filter(
        SoftwareApplication.slug == slug,
        SoftwareApplication.is_published.is_(True),
    ).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return _application_data(application)


@router.get("/applications/{slug}/reviews")
def list_application_reviews(slug: str, db: Session = Depends(get_db)):
    application = db.query(SoftwareApplication).filter(
        SoftwareApplication.slug == slug,
        SoftwareApplication.is_published.is_(True),
    ).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    reviews = db.query(SoftwareReview).filter(
        SoftwareReview.application_id == application.id,
        SoftwareReview.is_approved.is_(True),
    ).order_by(SoftwareReview.created_at.desc()).all()
    return {
        "items": [
            {
                "id": review.id,
                "display_name": review.display_name,
                "rating": review.rating,
                "comment": review.comment,
                "created_at": review.created_at.isoformat() if review.created_at else None,
            }
            for review in reviews
        ],
        "review_count": len(reviews),
        "average_rating": round(sum(review.rating for review in reviews) / len(reviews), 1) if reviews else None,
    }


@router.post("/applications/{slug}/reviews", status_code=201)
def submit_application_review(slug: str, submission: ReviewSubmission, db: Session = Depends(get_db)):
    application = db.query(SoftwareApplication).filter(
        SoftwareApplication.slug == slug,
        SoftwareApplication.is_published.is_(True),
    ).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    comment = submission.comment.strip()
    if len(comment) < 4:
        raise HTTPException(status_code=422, detail="Review must contain at least 4 characters")
    review = SoftwareReview(
        application_id=application.id,
        display_name=submission.display_name.strip()[:80] or "Guest",
        rating=submission.rating,
        comment=comment,
    )
    db.add(review)
    db.commit()
    return {"id": review.id, "status": "pending_moderation"}


@router.post("/suggestions", status_code=201)
def submit_software_suggestion(submission: SuggestionSubmission, db: Session = Depends(get_db)):
    title = submission.title.strip()
    details = submission.details.strip()
    if len(title) < 4 or len(details) < 10:
        raise HTTPException(status_code=422, detail="Add a clear title and at least 10 characters of detail")
    suggestion = SoftwareSuggestion(
        title=title,
        details=details,
        category=submission.category.strip()[:80] if submission.category and submission.category.strip() else None,
    )
    db.add(suggestion)
    db.commit()
    return {"id": suggestion.id, "status": "received"}


@router.get("/admin/feedback")
def owner_feedback(db: Session = Depends(get_db), _: str = Depends(require_owner)):
    reviews = db.query(SoftwareReview, SoftwareApplication.name, SoftwareApplication.slug).join(
        SoftwareApplication, SoftwareReview.application_id == SoftwareApplication.id
    ).order_by(SoftwareReview.created_at.desc()).all()
    suggestions = db.query(SoftwareSuggestion).order_by(SoftwareSuggestion.created_at.desc()).all()
    return {
        "reviews": [
            {
                "id": review.id,
                "application_name": app_name,
                "application_slug": app_slug,
                "display_name": review.display_name,
                "rating": review.rating,
                "comment": review.comment,
                "is_approved": review.is_approved,
                "created_at": review.created_at.isoformat() if review.created_at else None,
            }
            for review, app_name, app_slug in reviews
        ],
        "suggestions": [
            {
                "id": suggestion.id,
                "title": suggestion.title,
                "details": suggestion.details,
                "category": suggestion.category,
                "status": suggestion.status,
                "created_at": suggestion.created_at.isoformat() if suggestion.created_at else None,
            }
            for suggestion in suggestions
        ],
    }


@router.patch("/admin/reviews/{review_id}")
def moderate_review(review_id: str, decision: ReviewApproval, db: Session = Depends(get_db), _: str = Depends(require_owner)):
    review = db.query(SoftwareReview).filter(SoftwareReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    review.is_approved = decision.is_approved
    db.commit()
    return {"id": review.id, "is_approved": review.is_approved}


@router.patch("/admin/suggestions/{suggestion_id}")
def update_suggestion_status(
    suggestion_id: str,
    update: SuggestionReview,
    db: Session = Depends(get_db),
    _: str = Depends(require_owner),
):
    suggestion = db.query(SoftwareSuggestion).filter(SoftwareSuggestion.id == suggestion_id).first()
    if not suggestion:
        raise HTTPException(status_code=404, detail="Suggestion not found")
    suggestion.status = update.status
    db.commit()
    return {"id": suggestion.id, "status": suggestion.status}


@router.get("/applications/{slug}/download")
def download_application(slug: str, request_id: uuid.UUID, db: Session = Depends(get_db)):
    application = db.query(SoftwareApplication).filter(
        SoftwareApplication.slug == slug,
        SoftwareApplication.is_published.is_(True),
    ).first()
    if not application or not application.installer_filename:
        raise HTTPException(status_code=404, detail="This application is not currently available for download")
    if is_r2_enabled():
        file_response = RedirectResponse(
            presigned_file_url(
                application.installer_filename,
                download_name=application.installer_original_name or application.installer_filename,
                content_type="application/octet-stream",
            ),
            status_code=307,
        )
    else:
        installers, _ = _storage_paths()
        path = installers / application.installer_filename
        if not path.is_file():
            raise HTTPException(status_code=404, detail="Installer file is unavailable")
        file_response = FileResponse(path, filename=application.installer_original_name or path.name)

    request_key = str(request_id)
    existing = db.query(SoftwareDownload.id).filter(
        SoftwareDownload.application_id == application.id,
        SoftwareDownload.request_id == request_key,
    ).first()
    if not existing:
        db.add(SoftwareDownload(application_id=application.id, request_id=request_key, version=application.version))
        application.download_count += 1
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
    return file_response


@router.get("/admin/applications")
def owner_list_applications(db: Session = Depends(get_db), _: str = Depends(require_owner)):
    apps = db.query(SoftwareApplication).order_by(SoftwareApplication.updated_at.desc()).all()
    return [_application_data(app) for app in apps]


@router.post("/admin/applications")
async def create_application(
    name: str = Form(...),
    category: str = Form(...),
    tagline: str = Form(""),
    description: str = Form(""),
    version: str = Form("1.0.0"),
    supported_windows: str = Form("Windows 10 and 11"),
    features: str = Form(""),
    changelog: str = Form(""),
    installation_instructions: str = Form(""),
    is_published: bool = Form(False),
    installer: Optional[UploadFile] = File(None),
    icon: Optional[UploadFile] = File(None),
    screenshots: Optional[List[UploadFile]] = File(None),
    db: Session = Depends(get_db),
    _: str = Depends(require_owner),
):
    if not category.strip():
        raise HTTPException(status_code=400, detail="Choose a category for this application")
    if is_published and not installer:
        raise HTTPException(status_code=400, detail="Add an installer before publishing this application")
    if len(screenshots or []) > 10:
        raise HTTPException(status_code=400, detail="Upload no more than 10 screenshots at a time")
    slug = _slugify(name)
    if db.query(SoftwareApplication.id).filter(SoftwareApplication.slug == slug).first():
        raise HTTPException(status_code=409, detail="An application with this name already exists")
    stored_installer = await _save_installer(installer) if installer else (None, None, None, None)
    icon_filename = await _save_image(icon) if icon else None
    screenshot_names = []
    for image in screenshots or []:
        screenshot_names.append(await _save_image(image))
    if is_published and not stored_installer[0]:
        raise HTTPException(status_code=400, detail="Add an installer before publishing this application")
    application = SoftwareApplication(
        name=name.strip(), slug=slug, category=category.strip()[:80], tagline=tagline.strip()[:240],
        description=description.strip(), version=version.strip()[:40],
        supported_windows=supported_windows.strip()[:160],
        features=[item.strip() for item in features.splitlines() if item.strip()],
        changelog=changelog.strip(), installation_instructions=installation_instructions.strip(),
        installer_filename=stored_installer[0], installer_original_name=stored_installer[1],
        installer_size=stored_installer[2], installer_sha256=stored_installer[3],
        icon_filename=icon_filename, screenshot_filenames=screenshot_names, is_published=is_published,
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return _application_data(application)


@router.patch("/admin/applications/{application_id}")
async def update_application(
    application_id: str,
    name: Optional[str] = Form(None),
    category: Optional[str] = Form(None),
    tagline: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    version: Optional[str] = Form(None),
    supported_windows: Optional[str] = Form(None),
    features: Optional[str] = Form(None),
    changelog: Optional[str] = Form(None),
    installation_instructions: Optional[str] = Form(None),
    is_published: Optional[bool] = Form(None),
    installer: Optional[UploadFile] = File(None),
    icon: Optional[UploadFile] = File(None),
    screenshots: Optional[List[UploadFile]] = File(None),
    db: Session = Depends(get_db),
    _: str = Depends(require_owner),
):
    application = db.query(SoftwareApplication).filter(SoftwareApplication.id == application_id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    if len(screenshots or []) > 10:
        raise HTTPException(status_code=400, detail="Upload no more than 10 screenshots at a time")
    if name is not None:
        application.name = name.strip()[:160]
        new_slug = _slugify(name)
        duplicate = db.query(SoftwareApplication.id).filter(
            SoftwareApplication.slug == new_slug,
            SoftwareApplication.id != application_id,
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="An application with this name already exists")
        application.slug = new_slug
    for field in ("category", "tagline", "description", "version", "supported_windows", "changelog", "installation_instructions"):
        value = locals()[field]
        if value is not None:
            setattr(application, field, value.strip())
    if features is not None:
        application.features = [item.strip() for item in features.splitlines() if item.strip()]
    replaced_files = []
    if installer:
        previous_key = application.installer_filename
        saved = await _save_installer(installer, replacing_key=previous_key)
        application.installer_filename, application.installer_original_name, application.installer_size, application.installer_sha256 = saved
        if previous_key and previous_key != saved[0]:
            replaced_files.append(("installer", previous_key))
    if icon:
        previous_key = application.icon_filename
        application.icon_filename = await _save_image(icon, replacing_key=previous_key)
        if previous_key and previous_key != application.icon_filename:
            replaced_files.append(("media", previous_key))
    if screenshots:
        previous_keys = application.screenshot_filenames or []
        application.screenshot_filenames = [await _save_image(image) for image in screenshots]
        replaced_files.extend(("media", key) for key in previous_keys)
    if is_published is not None:
        application.is_published = is_published
    if application.is_published and not application.installer_filename:
        raise HTTPException(status_code=400, detail="Add an installer before publishing this application")
    db.commit()
    db.refresh(application)
    for kind, filename in replaced_files:
        try:
            await asyncio.to_thread(_delete_stored_file, kind, filename)
        except HTTPException:
            pass
    return _application_data(application)


@router.delete("/admin/applications/{application_id}", status_code=204)
def delete_application(application_id: str, db: Session = Depends(get_db), _: str = Depends(require_owner)):
    application = db.query(SoftwareApplication).filter(SoftwareApplication.id == application_id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    stored_files = [
        ("installer", application.installer_filename),
        ("media", application.icon_filename),
        *(('media', filename) for filename in application.screenshot_filenames or []),
    ]
    db.query(SoftwareDownload).filter(SoftwareDownload.application_id == application.id).delete(synchronize_session=False)
    db.query(SoftwareReview).filter(SoftwareReview.application_id == application.id).delete(synchronize_session=False)
    db.delete(application)
    db.commit()
    for kind, filename in stored_files:
        try:
            _delete_stored_file(kind, filename)
        except HTTPException:
            pass
    return None


@router.post("/analytics/visit", status_code=202)
def record_website_visit(submission: WebsiteVisitSubmission, db: Session = Depends(get_db)):
    page_path = submission.page_path
    if (
        not page_path.startswith("/")
        or page_path.startswith("//")
        or "?" in page_path
        or "#" in page_path
        or any(ord(character) < 32 for character in page_path)
    ):
        raise HTTPException(status_code=422, detail="Provide a page path without a query string")

    normalized_path = page_path.rstrip("/") or "/"
    if normalized_path == "/board" or normalized_path.startswith("/owner/") or normalized_path == "/owner":
        return {"recorded": False}

    db.add(WebsiteVisit(
        session_hash=hashlib.sha256(str(submission.visitor_session_id).encode("utf-8")).hexdigest(),
        page_path=normalized_path,
    ))
    db.commit()
    return {"recorded": True}


@router.get("/admin/analytics")
def owner_analytics(db: Session = Depends(get_db), _: str = Depends(require_owner)):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    day_ago = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_ago = day_ago - timedelta(days=now.weekday())
    month_ago = day_ago.replace(day=1)
    downloads = db.query(SoftwareDownload)
    visits = db.query(WebsiteVisit)
    visit_week_start = day_ago - timedelta(days=6)
    today_visits = visits.filter(WebsiteVisit.visited_at >= day_ago)
    weekly_visits = visits.filter(WebsiteVisit.visited_at >= visit_week_start)
    daily_visit_rows = db.query(
        func.date(WebsiteVisit.visited_at), func.count(WebsiteVisit.id)
    ).filter(WebsiteVisit.visited_at >= visit_week_start).group_by(func.date(WebsiteVisit.visited_at)).all()
    daily_visit_counts = {str(visit_date): count for visit_date, count in daily_visit_rows}
    daily_page_views = [
        {
            "date": (visit_week_start + timedelta(days=offset)).date().isoformat(),
            "views": daily_visit_counts.get((visit_week_start + timedelta(days=offset)).date().isoformat(), 0),
        }
        for offset in range(7)
    ]
    top_pages = db.query(
        WebsiteVisit.page_path, func.count(WebsiteVisit.id).label("views")
    ).filter(WebsiteVisit.visited_at >= visit_week_start).group_by(
        WebsiteVisit.page_path
    ).order_by(func.count(WebsiteVisit.id).desc()).limit(5).all()
    return {
        "application_count": db.query(SoftwareApplication).count(),
        "published_count": db.query(SoftwareApplication).filter(SoftwareApplication.is_published.is_(True)).count(),
        "total_download_requests": downloads.count(),
        "downloads_today": downloads.filter(SoftwareDownload.requested_at >= day_ago).count(),
        "downloads_this_week": downloads.filter(SoftwareDownload.requested_at >= week_ago).count(),
        "downloads_this_month": downloads.filter(SoftwareDownload.requested_at >= month_ago).count(),
        "pending_reviews": db.query(SoftwareReview).filter(SoftwareReview.is_approved.is_(False)).count(),
        "new_suggestions": db.query(SoftwareSuggestion).filter(SoftwareSuggestion.status == "new").count(),
        "total_page_views": visits.count(),
        "page_views_today": today_visits.count(),
        "visitors_today": today_visits.with_entities(func.count(func.distinct(WebsiteVisit.session_hash))).scalar() or 0,
        "page_views_this_week": weekly_visits.count(),
        "daily_page_views": daily_page_views,
        "top_pages": [{"path": page_path, "views": count} for page_path, count in top_pages],
        "top_applications": [
            {"name": app.name, "downloads": app.download_count}
            for app in db.query(SoftwareApplication).order_by(SoftwareApplication.download_count.desc()).limit(5).all()
        ],
    }