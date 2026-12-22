"""Application configuration loaded from backend/.env via python-dotenv."""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BACKEND_DIR / ".env"

# Load backend/.env regardless of current working directory.
load_dotenv(ENV_FILE, override=False)

DEFAULT_CORS_ORIGINS = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
)
DEFAULT_CORS_ORIGIN_REGEX = r"^https://([a-zA-Z0-9-]+\.)*vercel\.app$"


def _parse_csv_env(name: str, defaults: tuple[str, ...]) -> list[str]:
    raw = os.getenv(name, "").strip()
    if not raw:
        return list(defaults)
    return [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    """Immutable runtime settings."""

    gas_url: str
    owner_email: str
    admin_token: str
    cors_origins: list[str]
    cors_origin_regex: str | None
    gas_timeout_seconds: float


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Read and cache application settings from environment variables."""
    timeout_raw = os.getenv("GAS_TIMEOUT_SECONDS", "30").strip()
    try:
        timeout = max(5.0, float(timeout_raw))
    except ValueError:
        timeout = 60.0

    origin_regex = os.getenv("CORS_ORIGIN_REGEX", DEFAULT_CORS_ORIGIN_REGEX).strip() or None

    return Settings(
        gas_url=os.getenv("GAS_URL", "").strip(),
        owner_email=os.getenv("OWNER_EMAIL", "").strip(),
        admin_token=os.getenv("ADMIN_TOKEN", "").strip(),
        cors_origins=_parse_csv_env("CORS_ORIGINS", DEFAULT_CORS_ORIGINS),
        cors_origin_regex=origin_regex,
        gas_timeout_seconds=timeout,
    )
