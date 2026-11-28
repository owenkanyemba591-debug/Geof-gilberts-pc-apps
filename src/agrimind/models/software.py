"""Database models for the Geof Gilberts software marketplace."""
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint

from agrimind.database.connection import Base


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class SoftwareApplication(Base):
    __tablename__ = "software_applications"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(160), nullable=False, index=True)
    slug = Column(String(180), unique=True, nullable=False, index=True)
    tagline = Column(String(240), nullable=False, default="")
    description = Column(Text, nullable=False, default="")
    category = Column(String(80), nullable=False, index=True)
    version = Column(String(40), nullable=False, default="1.0.0")
    supported_windows = Column(String(160), nullable=False, default="Windows 10 and 11")
    features = Column(JSON, nullable=False, default=list)
    changelog = Column(Text, nullable=False, default="")
    installation_instructions = Column(Text, nullable=False, default="")
    icon_filename = Column(String(240), nullable=True)
    screenshot_filenames = Column(JSON, nullable=False, default=list)
    installer_filename = Column(String(240), nullable=True)
    installer_original_name = Column(String(240), nullable=True)
    installer_size = Column(Integer, nullable=True)
    installer_sha256 = Column(String(64), nullable=True)
    is_published = Column(Boolean, nullable=False, default=False, index=True)
    download_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, nullable=False, default=utc_now)
    updated_at = Column(DateTime, nullable=False, default=utc_now, onupdate=utc_now)


class SoftwareDownload(Base):
    __tablename__ = "software_downloads"
    __table_args__ = (UniqueConstraint("application_id", "request_id", name="uq_software_download_request"),)

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    application_id = Column(String, ForeignKey("software_applications.id", ondelete="CASCADE"), nullable=False, index=True)
    request_id = Column(String(36), nullable=False)
    version = Column(String(40), nullable=False)
    requested_at = Column(DateTime, nullable=False, default=utc_now, index=True)


class WebsiteVisit(Base):
    __tablename__ = "website_visits"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_hash = Column(String(64), nullable=False, index=True)
    page_path = Column(String(200), nullable=False, index=True)
    visited_at = Column(DateTime, nullable=False, default=utc_now, index=True)


class SoftwareReview(Base):
    __tablename__ = "software_reviews"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    application_id = Column(String, ForeignKey("software_applications.id", ondelete="CASCADE"), nullable=False, index=True)
    display_name = Column(String(80), nullable=False, default="Guest")
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=False)
    is_approved = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime, nullable=False, default=utc_now, index=True)


class SoftwareSuggestion(Base):
    __tablename__ = "software_suggestions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(120), nullable=False)
    details = Column(Text, nullable=False)
    category = Column(String(80), nullable=True)
    status = Column(String(20), nullable=False, default="new", index=True)
    created_at = Column(DateTime, nullable=False, default=utc_now, index=True)