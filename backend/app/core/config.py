"""All backend settings, read from environment variables or backend/.env."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_ignore_empty=True,
        extra="ignore",
        hide_input_in_errors=True,
    )

    # Production is the default so that a server with no settings never shows development details.
    environment: Literal["development", "test", "production"] = "production"
    cors_origins: str = ""

    supabase_url: str | None = None
    supabase_publishable_key: str | None = None
    # SecretStr prints as ******** so that a key cannot leak into logs by accident.
    supabase_secret_key: SecretStr | None = None
    openai_api_key: SecretStr | None = None

    @field_validator("supabase_publishable_key")
    @classmethod
    def publishable_key_is_not_secret(cls, value: str | None) -> str | None:
        if value and value.startswith("sb_secret_"):
            raise ValueError("This is the Supabase SECRET key. Put it in SUPABASE_SECRET_KEY.")
        return value

    @field_validator("supabase_secret_key")
    @classmethod
    def secret_key_is_not_publishable(cls, value: SecretStr | None) -> SecretStr | None:
        if value and value.get_secret_value().startswith("sb_publishable_"):
            raise ValueError("This is the publishable key. Put it in SUPABASE_PUBLISHABLE_KEY.")
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
