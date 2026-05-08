"""Application configuration."""

from functools import lru_cache
from typing import Literal

from pydantic import PostgresDsn, RedisDsn
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "Nota"
    app_version: str = "0.1.0"
    debug: bool = False
    environment: Literal["development", "staging", "production"] = "development"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    # Store as string, parse in property
    allowed_origins_str: str = "http://localhost:5173,http://localhost:3000"

    @property
    def allowed_origins(self) -> list[str]:
        """Parse allowed origins from comma-separated string."""
        return [origin.strip() for origin in self.allowed_origins_str.split(",") if origin.strip()]

    # Database
    database_url: PostgresDsn = "postgresql+asyncpg://postgres:postgres@localhost:5432/nota"  # type: ignore

    # Redis
    redis_url: RedisDsn = "redis://localhost:6379/0"  # type: ignore

    # JWT
    secret_key: str = "your-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    # AI Services
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    # Main model for generating materials (Claude Sonnet 4.5)
    ai_main_model: str = "claude-sonnet-4-5-20241022"
    # Compression model for summaries (GPT-4 mini)
    ai_compression_model: str = "gpt-4o-mini"

    # Speech Recognition (Vosk)
    vosk_model_path: str = "./models/vosk-model-small-ru"

    # Storage (S3-compatible)
    storage_type: Literal["local", "s3"] = "local"
    s3_bucket: str = ""
    s3_region: str = "us-east-1"
    s3_access_key: str = ""
    s3_secret_key: str = ""
    s3_endpoint_url: str | None = None
    local_storage_path: str = "./uploads"

    # Subscription limits
    free_lessons_per_month: int = 5
    basic_lessons_per_month: int = 50
    pro_lessons_per_month: int = 200

    # File upload limits
    max_audio_file_size_mb: int = 100
    max_video_file_size_mb: int = 500
    # Store as strings to avoid JSON parsing issues
    allowed_audio_extensions_str: str = ".mp3,.wav,.m4a,.ogg,.webm"
    allowed_video_extensions_str: str = ".mp4,.mov,.avi,.webm"

    @property
    def allowed_audio_extensions(self) -> list[str]:
        """Parse allowed audio extensions from comma-separated string."""
        return [ext.strip() for ext in self.allowed_audio_extensions_str.split(",") if ext.strip()]

    @property
    def allowed_video_extensions(self) -> list[str]:
        """Parse allowed video extensions from comma-separated string."""
        return [ext.strip() for ext in self.allowed_video_extensions_str.split(",") if ext.strip()]


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()
