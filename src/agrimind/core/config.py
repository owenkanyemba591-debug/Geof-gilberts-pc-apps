"""
Application configuration settings loaded from environment variables.
"""
from typing import List
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "Geof Gilberts PC Apps"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    SECRET_KEY: str = "your-secret-key-change-in-production"
    API_V1_PREFIX: str = "/api/v1"

    # Database
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/agrimind_db"

    # OpenAI
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    OPENAI_VISION_MODEL: str = "gpt-4o"

    # Embedding Model
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"

    # ChromaDB
    CHROMA_DB_PATH: str = "./chroma_data"
    CHROMA_COLLECTION: str = "agrimind_knowledge"
    VECTOR_SEARCH_ENABLED: bool = False

    # Image Recognition
    IMAGE_MODEL: str = "google/vit-base-patch16-224-in21k"

    # Weather API
    WEATHER_API_KEY: str = ""

    # Market Price API
    MARKET_API_KEY: str = ""

    # AWS S3
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_BUCKET_NAME: str = "agrimind-images"
    AWS_REGION: str = "us-east-1"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    JWT_SECRET_KEY: str = "your-jwt-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440

    # Software marketplace owner account. Configure both values before enabling publishing.
    OWNER_USERNAME: str = ""
    OWNER_PASSWORD_HASH: str = ""
    SOFTWARE_STORAGE_DIR: str = "./software_storage"
    SOFTWARE_MAX_FILE_SIZE: int = 2147483648
    SOFTWARE_STORAGE_BACKEND: str = "local"
    R2_ACCOUNT_ID: str = ""
    R2_ACCESS_KEY_ID: str = ""
    R2_SECRET_ACCESS_KEY: str = ""
    R2_BUCKET_NAME: str = ""
    R2_STORAGE_LIMIT_BYTES: int = 8589934592

    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:3001"]

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
