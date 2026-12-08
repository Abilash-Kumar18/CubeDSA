from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(ROOT_DIR / ".env.local"), str(ROOT_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "CubeDSA API"
    app_version: str = "0.1.0"
    node_env: Literal["development", "production", "test"] = "development"
    port: int = 4000
    app_url: str = "http://localhost:3000"
    cors_origins: str = "http://localhost:3000"
    trust_proxy_headers: bool = False
    max_request_body_bytes: int = 1_048_576

    database_url: str = Field(
        default=f"sqlite+aiosqlite:///{(ROOT_DIR / 'backend' / 'cubedsa.db').as_posix()}",
        repr=False,
    )
    redis_url: str = Field(default="redis://localhost:6379/0", repr=False)

    jwt_secret: str = Field(default="dev-only-change-me-in-production-32-bytes", repr=False)
    jwt_algorithm: str = "HS256"
    access_token_ttl_minutes: int = 15
    refresh_token_ttl_days: int = 14
    password_pepper: str = Field(default="dev-only-pepper-change-me", repr=False)
    email_verification_ttl_hours: int = 24
    password_reset_ttl_minutes: int = 30

    # OAuth 2.0 (Google & GitHub)
    google_client_id: str = ""
    google_client_secret: str = Field(default="", repr=False)
    google_redirect_uri: str = "http://localhost:4000/api/v1/auth/oauth/google/callback"
    github_client_id: str = ""
    github_client_secret: str = Field(default="", repr=False)
    github_redirect_uri: str = "http://localhost:4000/api/v1/auth/oauth/github/callback"

    gemini_api_key: str = Field(default="", repr=False)
    gemini_model: str = "gemini-2.5-flash"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
