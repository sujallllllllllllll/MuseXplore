"""
MuseXplore Backend Configuration
Loads settings from environment variables (with .env support) and sensible defaults.
"""

from __future__ import annotations
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    APP_TITLE: str = "MuseXplore API"
    APP_VERSION: str = "2.1.0"
    APP_DESCRIPTION: str = "Hardened backend for Nehru Science Centre interactive exhibit guide."

    # Paths
    DATA_DIR: Path = BASE_DIR / "data"
    EXHIBITS_SEED_PATH: Path = Path(
        os.getenv("EXHIBITS_SEED_PATH", str(DATA_DIR / "exhibits.json"))
    )
    DATABASE_PATH: Path = Path(
        os.getenv("DATABASE_PATH", str(DATA_DIR / "musexplore.db"))
    )
    TTS_CACHE_DIR: Path = Path(
        os.getenv("TTS_CACHE_DIR", str(BASE_DIR / "cache" / "tts"))
    )

    # Security & Auth
    SECRET_KEY: str = os.getenv("SECRET_KEY", "musexplore-dev-secret-change-in-prod")
    ADMIN_USERNAME: str = os.getenv("ADMIN_USERNAME", "admin")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "musexplore-staff-2026")
    TOKEN_TTL_SECONDS: int = int(os.getenv("TOKEN_TTL_SECONDS", "86400"))

    # CORS
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,https://localhost:5173,http://127.0.0.1:5173,https://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ]

    # Rate Limiting (requests per window per client IP)
    RATE_LIMIT_REQUESTS: int = int(os.getenv("RATE_LIMIT_REQUESTS", "120"))
    RATE_LIMIT_WINDOW_SECONDS: int = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))

    # TTS
    TTS_MAX_CHARS: int = int(os.getenv("TTS_MAX_CHARS", "5000"))

    # Optional public API base URL override
    API_BASE_URL: str | None = os.getenv("API_BASE_URL")


settings = Settings()
