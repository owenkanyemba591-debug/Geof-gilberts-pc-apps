import asyncio
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from agrimind.api.routes import software as software_routes
from agrimind.core.security import create_access_token, decode_access_token
from agrimind.database.connection import Base
from agrimind.models.software import SoftwareApplication, SoftwareDownload, SoftwareReview, SoftwareSuggestion, WebsiteVisit


class SoftwareRouteTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        Base.metadata.create_all(self.engine)
        self.session = sessionmaker(bind=self.engine)()

    def tearDown(self):
        self.session.close()
        self.engine.dispose()

    def add_application(self, **overrides):
        values = {
            "name": "Desktop Notes",
            "slug": "desktop-notes",
            "tagline": "A simple notes tool",
            "description": "A searchable offline notes application.",
            "category": "Productivity",
            "version": "1.2.0",
            "is_published": True,
        }
        values.update(overrides)
        application = SoftwareApplication(**values)
        self.session.add(application)
        self.session.commit()
        return application

    def test_public_catalog_never_returns_drafts(self):
        self.add_application()
        self.add_application(name="Unreleased Tool", slug="unreleased-tool", is_published=False)

        catalog = software_routes.list_applications(db=self.session)

        self.assertEqual([app["slug"] for app in catalog], ["desktop-notes"])

    def test_application_media_urls_use_the_frontend_proxy_prefix(self):
        filename = f"{'a' * 32}.png"
        application = self.add_application(icon_filename=filename, screenshot_filenames=[filename])

        data = software_routes._application_data(application)

        self.assertEqual(data["icon_url"], f"/api/applications/media/{filename}")
        self.assertEqual(data["screenshots"], [f"/api/applications/media/{filename}"])

    def test_public_search_and_category_filters(self):
        self.add_application()
        self.add_application(name="Photo Helper", slug="photo-helper", category="Images")

        catalog = software_routes.list_applications(q="offline", category="Productivity", db=self.session)

        self.assertEqual([app["name"] for app in catalog], ["Desktop Notes"])

    def test_owner_can_save_an_unpublished_draft_without_a_file(self):
        draft = asyncio.run(software_routes.create_application(
            name="Draft Utility", category="Tools", tagline="", description="", version="1.0.0",
            supported_windows="Windows 11", features="", changelog="", installation_instructions="",
            is_published=False, installer=None, icon=None, screenshots=None, db=self.session, _="owner",
        ))

        self.assertFalse(draft["is_published"])
        self.assertFalse(draft["file_available"])
        self.assertEqual(self.session.query(SoftwareApplication).count(), 1)

    def test_publishing_requires_an_installer(self):
        with self.assertRaises(HTTPException) as error:
            asyncio.run(software_routes.create_application(
                name="Missing Installer", category="Tools", tagline="", description="", version="1.0.0",
                supported_windows="Windows 11", features="", changelog="", installation_instructions="",
                is_published=True, installer=None, icon=None, screenshots=None, db=self.session, _="owner",
            ))

        self.assertEqual(error.exception.status_code, 400)
        self.assertEqual(self.session.query(SoftwareApplication).count(), 0)

    def test_owner_access_rejects_another_admin_claim(self):
        with patch.object(software_routes.settings, "OWNER_USERNAME", "geof"), \
                patch.object(software_routes.settings, "OWNER_PASSWORD_HASH", "bcrypt-hash"), \
                patch.object(software_routes.settings, "JWT_SECRET_KEY", "s" * 64):
            token = create_access_token({"sub": "someone-else", "role": "owner"})

            with self.assertRaises(HTTPException) as error:
                software_routes.require_owner(f"Bearer {token}")

        self.assertEqual(error.exception.status_code, 401)

    def test_owner_login_issues_only_the_configured_owner_identity(self):
        with patch.object(software_routes.settings, "OWNER_USERNAME", "geof"), \
                patch.object(software_routes.settings, "OWNER_PASSWORD_HASH", "bcrypt-hash"), \
                patch.object(software_routes.settings, "JWT_SECRET_KEY", "s" * 64), \
                patch.object(software_routes, "verify_password", return_value=True):
            result = software_routes.owner_login(username="geof", password="owner-password")
            payload = decode_access_token(result["access_token"])

            self.assertEqual(payload["sub"], "geof-owner:geof")
            self.assertEqual(software_routes.require_owner(f"Bearer {result['access_token']}"), "geof-owner:geof")

    def test_application_exposes_only_marketplace_routes(self):
        from agrimind.main import app

        paths = set(app.openapi()["paths"])

        self.assertIn("/api/v1/applications", paths)
        self.assertIn("/api/v1/applications/{slug}/reviews", paths)
        self.assertIn("/api/v1/suggestions", paths)
        self.assertIn("/api/v1/analytics/visit", paths)
        self.assertIn("/api/v1/admin/applications", paths)
        self.assertIn("/api/v1/admin/feedback", paths)
        self.assertIn("/api/v1/admin/reviews/{review_id}", paths)
        self.assertNotIn("/api/v1/auth/register", paths)
        self.assertNotIn("/uploads", paths)

    def test_database_initialization_failure_prevents_startup(self):
        from agrimind.main import app, lifespan

        async def start_application():
            async with lifespan(app):
                self.fail("Application startup should stop when database initialization fails")

        with patch("agrimind.main.init_db", side_effect=RuntimeError("database unavailable")):
            with self.assertRaisesRegex(RuntimeError, "database unavailable"):
                asyncio.run(start_application())

    def test_health_check_reports_database_outage(self):
        from agrimind.main import health_check

        with patch("agrimind.database.connection.engine.connect", side_effect=RuntimeError("database unavailable")):
            with self.assertRaises(HTTPException) as error:
                health_check()

        self.assertEqual(error.exception.status_code, 503)

    def test_download_request_is_counted_once_for_same_request_id(self):
        application = self.add_application(installer_filename="notes.exe", installer_original_name="notes.exe")
        request_id = uuid.uuid4()
        with tempfile.TemporaryDirectory() as storage:
            installer_dir = Path(storage) / "installers"
            installer_dir.mkdir()
            (installer_dir / "notes.exe").write_bytes(b"installer")
            with patch.object(software_routes.settings, "SOFTWARE_STORAGE_DIR", storage):
                first = software_routes.download_application(application.slug, request_id, self.session)
                second = software_routes.download_application(application.slug, request_id, self.session)

        self.assertEqual(first.path, second.path)
        self.session.refresh(application)
        self.assertEqual(application.download_count, 1)
        self.assertEqual(self.session.query(SoftwareDownload).count(), 1)

    def test_r2_download_redirects_after_recording_the_request(self):
        application = self.add_application(
            installer_filename="notes.exe",
            installer_original_name="notes.exe",
        )
        request_id = uuid.uuid4()
        with patch.object(software_routes, "is_r2_enabled", return_value=True), \
                patch.object(software_routes, "presigned_file_url", return_value="https://files.example/signed"):
            response = software_routes.download_application(application.slug, request_id, self.session)

        self.assertEqual(response.status_code, 307)
        self.assertEqual(response.headers["location"], "https://files.example/signed")
        self.assertEqual(self.session.query(SoftwareDownload).count(), 1)
        self.assertEqual(application.download_count, 1)

    def test_r2_media_uses_a_signed_redirect(self):
        filename = f"{'b' * 32}.png"
        with patch.object(software_routes, "is_r2_enabled", return_value=True), \
                patch.object(software_routes, "presigned_file_url", return_value="https://files.example/image") as signed_url:
            response = software_routes.get_application_media(filename)

        self.assertEqual(response.status_code, 307)
        self.assertEqual(response.headers["location"], "https://files.example/image")
        signed_url.assert_called_once_with(filename, content_type="image/png")

    def test_public_page_visit_stores_only_a_hash_of_the_session_id(self):
        session_id = uuid.uuid4()
        result = software_routes.record_website_visit(
            software_routes.WebsiteVisitSubmission(visitor_session_id=session_id, page_path="/apps/"),
            self.session,
        )

        visit = self.session.query(WebsiteVisit).one()
        self.assertEqual(result, {"recorded": True})
        self.assertEqual(visit.page_path, "/apps")
        self.assertNotEqual(visit.session_hash, str(session_id))
        self.assertEqual(len(visit.session_hash), 64)

    def test_visit_tracker_rejects_query_strings_and_skips_owner_pages(self):
        session_id = uuid.uuid4()
        with self.assertRaises(HTTPException) as error:
            software_routes.record_website_visit(
                software_routes.WebsiteVisitSubmission(visitor_session_id=session_id, page_path="/apps?q=private"),
                self.session,
            )

        self.assertEqual(error.exception.status_code, 422)
        result = software_routes.record_website_visit(
            software_routes.WebsiteVisitSubmission(visitor_session_id=session_id, page_path="/owner/login"),
            self.session,
        )
        self.assertEqual(result, {"recorded": False})
        self.assertEqual(self.session.query(WebsiteVisit).count(), 0)

    def test_owner_analytics_reports_visit_totals_and_daily_sessions(self):
        today = software_routes.datetime.now(software_routes.timezone.utc).replace(tzinfo=None)
        session_hash = "a" * 64
        self.session.add_all([
            WebsiteVisit(session_hash=session_hash, page_path="/", visited_at=today),
            WebsiteVisit(session_hash=session_hash, page_path="/apps", visited_at=today),
            WebsiteVisit(session_hash="b" * 64, page_path="/apps", visited_at=today),
        ])
        self.session.commit()

        result = software_routes.owner_analytics(db=self.session, _="owner")

        self.assertEqual(result["total_page_views"], 3)
        self.assertEqual(result["page_views_today"], 3)
        self.assertEqual(result["visitors_today"], 2)
        self.assertEqual(result["daily_page_views"][-1]["views"], 3)
        self.assertEqual(result["top_pages"][0], {"path": "/apps", "views": 2})

    def test_application_reviews_are_private_until_owner_approves_them(self):
        application = self.add_application()
        submission = software_routes.ReviewSubmission(display_name="Reader", rating=5, comment="Very useful app")

        result = software_routes.submit_application_review(application.slug, submission, self.session)
        public_reviews = software_routes.list_application_reviews(application.slug, self.session)
        review = self.session.query(SoftwareReview).filter_by(id=result["id"]).one()

        self.assertEqual(result["status"], "pending_moderation")
        self.assertEqual(public_reviews["review_count"], 0)
        self.assertEqual(software_routes.moderate_review(review.id, software_routes.ReviewApproval(is_approved=True), self.session, "owner")["is_approved"], True)
        public_reviews = software_routes.list_application_reviews(application.slug, self.session)
        self.assertEqual(public_reviews["review_count"], 1)
        self.assertEqual(public_reviews["average_rating"], 5.0)

    def test_reviews_cannot_be_submitted_for_drafts(self):
        draft = self.add_application(name="Private Draft", slug="private-draft", is_published=False)

        with self.assertRaises(HTTPException) as error:
            software_routes.submit_application_review(
                draft.slug,
                software_routes.ReviewSubmission(rating=4, comment="Looks like a useful tool"),
                self.session,
            )

        self.assertEqual(error.exception.status_code, 404)
        self.assertEqual(self.session.query(SoftwareReview).count(), 0)

    def test_app_suggestions_are_saved_and_owner_can_update_their_status(self):
        response = software_routes.submit_software_suggestion(
            software_routes.SuggestionSubmission(
                title="A lightweight screenshot tool",
                details="It could capture a selected window and save it locally.",
                category="Productivity",
            ),
            self.session,
        )
        suggestion = self.session.query(SoftwareSuggestion).filter_by(id=response["id"]).one()

        result = software_routes.update_suggestion_status(
            suggestion.id,
            software_routes.SuggestionReview(status="considering"),
            self.session,
            "owner",
        )

        self.assertEqual(response["status"], "received")
        self.assertEqual(result["status"], "considering")


if __name__ == "__main__":
    unittest.main()