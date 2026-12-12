"""
Application configuration loaded from environment variables.
Never store secrets in source code — use .env or deployment secrets manager.
"""
from __future__ import annotations

import os
from typing import List
from pydantic_settings import BaseSettings
from pydantic import field_validator, model_validator
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "WELLORA API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"

    # Security
    SECRET_KEY: str = "change-this-secret-key-in-production-min-32-chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Database
    DB_HOST: str = "localhost"
    DB_PORT: int = 3306
    DB_USER: str = "root"
    DB_PASSWORD: str = ""
    DB_NAME: str = "wellora_db"

    # Assembled DATABASE_URL (can be overridden directly)
    DATABASE_URL: str = ""

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def assemble_db_url(cls, v: str, info) -> str:
        if isinstance(v, str) and v.strip():
            return v.strip()
        data = info.data
        host = data.get("DB_HOST", "localhost")
        port = int(data.get("DB_PORT", 3306))
        user = data.get("DB_USER", "root")
        password = data.get("DB_PASSWORD", "")
        name = data.get("DB_NAME", "wellora_db")
        return URL.create(
            drivername="mysql+pymysql",
            username=user,
            password=password if password != "" else None,
            host=host,
            port=port,
            database=name,
        ).render_as_string(hide_password=False)

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

    # Rate limiting
    RATE_LIMIT_AUTH: str = "10/minute"
    RATE_LIMIT_API: str = "100/minute"

    # Email
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAIL_FROM: str = "noreply@wellora.edu"
    EMAIL_ENABLED: bool = False

    # Seed data (development only)
    SEED_ENABLED: bool = True

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT.lower() == "development"

    @model_validator(mode="after")
    def validate_production_safety(self) -> "Settings":
        if self.ENVIRONMENT.lower() == "production":
            key_lower = self.SECRET_KEY.lower()
            if (
                len(self.SECRET_KEY) < 32
                or "change-this" in key_lower
                or "change_this" in key_lower
            ):
                raise ValueError("Production requires a strong SECRET_KEY (>= 32 chars, non-default).")
            if "*" in self.cors_origins_list:
                raise ValueError("CORS_ORIGINS cannot contain wildcard '*' when credentials are enabled in production.")
            if self.SEED_ENABLED:
                raise ValueError("SEED_ENABLED must be false in production.")
        return self

    model_config = {
        "env_file": os.path.join(os.path.dirname(__file__), "..", "..", ".env"),
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
        "extra": "ignore",
    }


settings = Settings()
