"""
Pydantic schemas for AgriMind AI API request/response validation.
"""
from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, EmailStr, Field


# ==================== User Schemas ====================

class UserBase(BaseModel):
    email: str
    username: str
    full_name: Optional[str] = None
    role: Optional[str] = "farmer"
    location: Optional[str] = None
    phone: Optional[str] = None
    farm_size_hectares: Optional[float] = None
    preferred_language: Optional[str] = "en"


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    phone: Optional[str] = None
    farm_size_hectares: Optional[float] = None
    preferred_language: Optional[str] = None


class UserResponse(UserBase):
    id: str
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


# ==================== Search Schemas ====================

class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    category: Optional[str] = None
    page: int = 1
    limit: int = 10


class SearchResult(BaseModel):
    id: str
    title: str
    content: str
    summary: Optional[str] = None
    category: str
    source_name: Optional[str] = None
    source_url: Optional[str] = None
    relevance_score: float


class SearchResponse(BaseModel):
    query: str
    ai_summary: str
    results: List[SearchResult] = []
    related_images: List[dict] = []
    recommended_actions: List[str] = []
    similar_questions: List[str] = []
    total_results: int = 0


# ==================== Image Analysis Schemas ====================

class ImageAnalysisResult(BaseModel):
    crop_identified: Optional[str] = None
    crop_confidence: float = 0.0
    disease_identified: Optional[str] = None
    disease_confidence: float = 0.0
    pest_identified: Optional[str] = None
    pest_confidence: float = 0.0
    nutrient_deficiency: Optional[str] = None
    deficiency_confidence: float = 0.0
    treatment_recommendations: List[str] = []
    detailed_description: str = ""
    farming_report: Optional[dict] = None


class ImageUploadResponse(BaseModel):
    image_id: str
    url: str
    analysis: ImageAnalysisResult


# ==================== Knowledge Base Schemas ====================

class KnowledgeArticleBase(BaseModel):
    title: str
    content: str
    summary: Optional[str] = None
    category: str
    tags: Optional[List[str]] = None
    author: Optional[str] = None
    source_url: Optional[str] = None
    source_name: Optional[str] = None


class KnowledgeArticleCreate(KnowledgeArticleBase):
    pass


class KnowledgeArticleUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    summary: Optional[str] = None
    tags: Optional[List[str]] = None


class KnowledgeArticleResponse(KnowledgeArticleBase):
    id: str
    slug: str
    is_verified: bool
    views: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ==================== Image Library Schemas ====================

class ImageLibraryBase(BaseModel):
    title: str
    description: Optional[str] = None
    category: str
    crop_type: Optional[str] = None
    disease_name: Optional[str] = None
    pest_name: Optional[str] = None
    tags: Optional[List[str]] = None


class ImageLibraryCreate(ImageLibraryBase):
    url: str
    thumbnail_url: Optional[str] = None


class ImageLibraryResponse(ImageLibraryBase):
    id: str
    url: str
    thumbnail_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ==================== Chat Schemas ====================

class ChatMessageBase(BaseModel):
    role: str
    content: str


class ChatMessageCreate(ChatMessageBase):
    session_id: str


class ChatMessageResponse(ChatMessageBase):
    id: str
    session_id: str
    created_at: datetime
    metadata: Optional[dict] = None

    class Config:
        from_attributes = True


class ChatSessionBase(BaseModel):
    title: Optional[str] = None


class ChatSessionResponse(ChatSessionBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    messages: List[ChatMessageResponse] = []

    class Config:
        from_attributes = True


# ==================== Crop Record Schemas ====================

class CropRecordBase(BaseModel):
    crop_name: str
    variety: Optional[str] = None
    planting_date: Optional[datetime] = None
    harvest_date: Optional[datetime] = None
    field_location: Optional[str] = None
    field_size_hectares: Optional[float] = None
    soil_type: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = "planted"


class CropRecordCreate(CropRecordBase):
    pass


class CropRecordUpdate(BaseModel):
    variety: Optional[str] = None
    harvest_date: Optional[datetime] = None
    notes: Optional[str] = None
    status: Optional[str] = None


class CropRecordResponse(CropRecordBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ==================== Market Price Schemas ====================

class MarketPriceBase(BaseModel):
    crop_name: str
    market_name: str
    location: Optional[str] = None
    price_per_unit: float
    unit: str = "kg"
    currency: str = "USD"


class MarketPriceCreate(MarketPriceBase):
    price_date: datetime


class MarketPriceResponse(MarketPriceBase):
    id: str
    price_date: datetime
    trend: Optional[str] = None
    source: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class MarketPriceTrend(BaseModel):
    crop_name: str
    market_name: str
    current_price: float
    previous_price: float
    change_percent: float
    trend: str
    recommendation: str


# ==================== Weather Schemas ====================

class WeatherRequest(BaseModel):
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class WeatherResponse(BaseModel):
    location: str
    latitude: float
    longitude: float
    temperature: float
    humidity: float
    rainfall: float
    wind_speed: float
    condition: str
    forecast: List[dict] = []
    farming_recommendation: str


# ==================== Recommendation Schemas ====================

class RecommendationRequest(BaseModel):
    location: Optional[str] = None
    crop_type: Optional[str] = None
    season: Optional[str] = None
    soil_type: Optional[str] = None


class RecommendationResponse(BaseModel):
    crop_recommendations: List[dict] = []
    planting_advice: str = ""
    fertilizer_recommendations: List[str] = []
    pest_alerts: List[str] = []
    weather_based_advice: str = ""


# ==================== Generic Response ====================

class MessageResponse(BaseModel):
    message: str


class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    limit: int
    pages: int
