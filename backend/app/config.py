"""
app/config.py
─────────────
Application configuration loaded from environment variables.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://nichevoice:nichevoice@localhost:5432/nichevoice"

    # Redis / Celery broker
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Stripe
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""

    # Storage
    STORAGE_ROOT: str = "/data/nichevoice"

    # Models
    QWEN_BASE_MODEL: str = "Qwen/Qwen2.5-Omni-7B"
    QWEN_CUSTOMVOICE_MODEL: str = "Qwen/Qwen2.5-Omni-7B"
    HF_HOME: str = "/data/hf_cache"

    # Frontend
    FRONTEND_URL: str = "http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=[".env", "../.env"],
        extra="ignore",
    )


settings = Settings()
