"""
Image upload and analysis routes.
"""
import uuid
import os
from datetime import datetime
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session

from agrimind.database.connection import get_db
from agrimind.models.models import UserImage
from agrimind.schemas.schemas import ImageUploadResponse, ImageAnalysisResult
from agrimind.services.vision.image_service import analyze_image_bytes
from agrimind.services.ai.openai_service import generate_farming_report

router = APIRouter(prefix="/images", tags=["Image Analysis"])

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "..", "..", "uploads")


@router.post("/upload", response_model=ImageUploadResponse)
async def upload_and_analyze_image(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: str = None  # Optional: for authenticated users
):
    """
    Upload a crop image and get AI analysis.
    Returns crop identification, disease/pest detection, and treatment recommendations.
    """
    # Validate file type
    allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG, and WebP images are supported"
        )

    # Read and validate file size (max 10MB)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image size must be less than 10MB"
        )

    # Save image
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_ext = os.path.splitext(file.filename)[1] or ".jpg"
    filename = f"{uuid.uuid4()}{file_ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    with open(filepath, "wb") as f:
        f.write(content)

    image_url = f"/uploads/{filename}"

    # Analyze image
    analysis = analyze_image_bytes(content)

    # Generate farming report
    farming_report = generate_farming_report(analysis.model_dump())
    analysis.farming_report = farming_report

    # Save to database
    user_image = UserImage(
        user_id=user_id or "anonymous",
        url=image_url,
        analysis_result=analysis.model_dump(),
        crop_identified=analysis.crop_identified,
        disease_identified=analysis.disease_identified,
        confidence_score=analysis.disease_confidence,
    )
    db.add(user_image)
    db.commit()
    db.refresh(user_image)

    return ImageUploadResponse(
        image_id=user_image.id,
        url=image_url,
        analysis=analysis
    )


@router.get("/gallery")
def get_image_gallery(
    category: str = None,
    crop_type: str = None,
    db: Session = Depends(get_db)
):
    """Get images from the image library."""
    from agrimind.models.models import ImageLibrary

    query = db.query(ImageLibrary)

    if category:
        query = query.filter(ImageLibrary.category == category)
    if crop_type:
        query = query.filter(ImageLibrary.crop_type.ilike(f"%{crop_type}%"))

    images = query.order_by(ImageLibrary.created_at.desc()).limit(50).all()

    return {
        "images": [
            {
                "id": img.id,
                "title": img.title,
                "description": img.description,
                "url": img.url,
                "thumbnail_url": img.thumbnail_url,
                "category": img.category,
                "crop_type": img.crop_type,
                "disease_name": img.disease_name,
            }
            for img in images
        ]
    }


@router.get("/categories")
def get_image_categories():
    """Get all available image categories."""
    return {
        "categories": [
            {"id": "maize_diseases", "name": "Maize Diseases", "count": 45},
            {"id": "tomato_diseases", "name": "Tomato Diseases", "count": 38},
            {"id": "pest_identification", "name": "Pest Identification", "count": 52},
            {"id": "fertilizer_deficiencies", "name": "Fertilizer Deficiencies", "count": 28},
            {"id": "livestock_diseases", "name": "Livestock Diseases", "count": 35},
            {"id": "crop_health", "name": "Crop Health", "count": 60},
            {"id": "weeds", "name": "Weeds", "count": 42},
            {"id": "other", "name": "Other", "count": 20},
        ]
    }
