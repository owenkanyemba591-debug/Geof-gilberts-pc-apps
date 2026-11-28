"""
SQLAlchemy models for AgriMind AI.
"""
import uuid
from datetime import datetime
from typing import List, Optional

from sqlalchemy import (
    Column, String, Text, Integer, Float, Boolean, DateTime,
    ForeignKey, Enum, JSON, UniqueConstraint, func, event
)
from sqlalchemy.orm import relationship
from agrimind.core.config import settings
import enum

from agrimind.database.connection import Base


# Use Enum values (not native DB enums) for SQLite compatibility
USE_NATIVE_ENUM = not settings.DATABASE_URL.startswith("sqlite")


# ==================== Enums ====================

class UserRole(str, enum.Enum):
    FARMER = "farmer"
    STUDENT = "student"
    RESEARCHER = "researcher"
    EXTENSION_WORKER = "extension_worker"
    ADMIN = "admin"


class KnowledgeCategory(str, enum.Enum):
    CROPS = "crops"
    LIVESTOCK = "livestock"
    DISEASES = "diseases"
    FERTILIZERS = "fertilizers"
    IRRIGATION = "irrigation"
    SOIL_MANAGEMENT = "soil_management"
    PEST_CONTROL = "pest_control"
    MARKET_PRICES = "market_prices"


class ImageCategory(str, enum.Enum):
    MAIZE_DISEASES = "maize_diseases"
    TOMATO_DISEASES = "tomato_diseases"
    PEST_IDENTIFICATION = "pest_identification"
    FERTILIZER_DEFICIENCIES = "fertilizer_deficiencies"
    LIVESTOCK_DISEASES = "livestock_diseases"
    CROP_HEALTH = "crop_health"
    WEEDS = "weeds"
    OTHER = "other"


# ==================== User Model ====================

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(200), nullable=True)
    role = Column(Enum(UserRole, native_enum=USE_NATIVE_ENUM), default=UserRole.FARMER, nullable=False)
    location = Column(String(200), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    phone = Column(String(20), nullable=True)
    farm_size_hectares = Column(Float, nullable=True)
    preferred_language = Column(String(10), default="en", nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, onupdate=datetime.utcnow)

    # Relationships
    saved_searches = relationship("SavedSearch", back_populates="user", cascade="all, delete-orphan")
    crop_records = relationship("CropRecord", back_populates="user", cascade="all, delete-orphan")
    uploaded_images = relationship("UserImage", back_populates="user", cascade="all, delete-orphan")
    chat_sessions = relationship("ChatSession", back_populates="user", cascade="all, delete-orphan")


# ==================== Knowledge Base ====================

class KnowledgeArticle(Base):
    __tablename__ = "knowledge_articles"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(300), nullable=False, index=True)
    slug = Column(String(300), unique=True, nullable=False, index=True)
    content = Column(Text, nullable=False)
    summary = Column(Text, nullable=True)
    category = Column(Enum(KnowledgeCategory, native_enum=USE_NATIVE_ENUM), nullable=False, index=True)
    tags = Column(JSON, nullable=True)  # List of tags
    author = Column(String(200), nullable=True)
    source_url = Column(String(500), nullable=True)
    source_name = Column(String(200), nullable=True)
    is_verified = Column(Boolean, default=False, nullable=False)
    views = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, onupdate=datetime.utcnow)

    # Relationships
    related_images = relationship("ImageLibrary", back_populates="article")


# ==================== Image Library ====================

class ImageLibrary(Base):
    __tablename__ = "image_library"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=True)
    url = Column(String(500), nullable=False)
    thumbnail_url = Column(String(500), nullable=True)
    category = Column(Enum(ImageCategory, native_enum=USE_NATIVE_ENUM), nullable=False, index=True)
    crop_type = Column(String(100), nullable=True, index=True)
    disease_name = Column(String(200), nullable=True, index=True)
    pest_name = Column(String(200), nullable=True, index=True)
    tags = Column(JSON, nullable=True)
    article_id = Column(String, ForeignKey("knowledge_articles.id"), nullable=True)
    uploaded_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    article = relationship("KnowledgeArticle", back_populates="related_images")


# ==================== User Uploaded Images ====================

class UserImage(Base):
    __tablename__ = "user_images"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    url = Column(String(500), nullable=False)
    thumbnail_url = Column(String(500), nullable=True)
    analysis_result = Column(JSON, nullable=True)
    crop_identified = Column(String(100), nullable=True)
    disease_identified = Column(String(200), nullable=True)
    confidence_score = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="uploaded_images")


# ==================== Crop Records ====================

class CropRecord(Base):
    __tablename__ = "crop_records"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    crop_name = Column(String(100), nullable=False, index=True)
    variety = Column(String(200), nullable=True)
    planting_date = Column(DateTime, nullable=True)
    harvest_date = Column(DateTime, nullable=True)
    field_location = Column(String(200), nullable=True)
    field_size_hectares = Column(Float, nullable=True)
    soil_type = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(50), default="planted", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="crop_records")


# ==================== Saved Searches ====================

class SavedSearch(Base):
    __tablename__ = "saved_searches"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    query = Column(String(500), nullable=False)
    result_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="saved_searches")


# ==================== Chat Sessions ====================

class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    title = Column(String(300), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="chat_sessions")
    messages = relationship("ChatMessage", back_populates="session",
                            cascade="all, delete-orphan",
                            order_by="ChatMessage.created_at")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("chat_sessions.id"), nullable=False)
    role = Column(String(20), nullable=False)  # "user" or "assistant"
    content = Column(Text, nullable=False)
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    session = relationship("ChatSession", back_populates="messages")


# ==================== Market Prices ====================

class MarketPrice(Base):
    __tablename__ = "market_prices"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    crop_name = Column(String(100), nullable=False, index=True)
    market_name = Column(String(200), nullable=False, index=True)
    location = Column(String(200), nullable=True)
    price_per_unit = Column(Float, nullable=False)
    unit = Column(String(20), default="kg", nullable=False)
    currency = Column(String(10), default="USD", nullable=False)
    price_date = Column(DateTime, nullable=False, index=True)
    trend = Column(String(20), nullable=True)  # "up", "down", "stable"
    source = Column(String(200), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


# ==================== Weather Data ====================

class WeatherData(Base):
    __tablename__ = "weather_data"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    location = Column(String(200), nullable=False, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    rainfall = Column(Float, nullable=True)
    wind_speed = Column(Float, nullable=True)
    condition = Column(String(100), nullable=True)
    forecast_data = Column(JSON, nullable=True)
    farming_recommendation = Column(Text, nullable=True)
    recorded_at = Column(DateTime, default=datetime.utcnow)
    valid_until = Column(DateTime, nullable=True)


# ==================== Search History ====================

class SearchHistory(Base):
    __tablename__ = "search_history"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    query = Column(String(500), nullable=False, index=True)
    result_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User")
