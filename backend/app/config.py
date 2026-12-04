"""
config.py - Environment settings and application configuration for CareBridge AI.
"""

import os
import secrets
from pathlib import Path
from typing import List
from dotenv import load_dotenv

# Search for .env in current directory or parent directories
env_path = Path(__file__).resolve().parent.parent / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _local_secret_key() -> str:
    configured_key = os.getenv("SECRET_KEY")
    if configured_key:
        return configured_key

    key_path = BACKEND_DIR / ".secret_key"
    if key_path.exists():
        key = key_path.read_text(encoding="utf-8").strip()
        if key:
            return key

    key = secrets.token_urlsafe(48)
    try:
        with key_path.open("x", encoding="utf-8") as secret_file:
            secret_file.write(key)
    except FileExistsError:
        key = key_path.read_text(encoding="utf-8").strip()
        if not key:
            raise RuntimeError(f"Local JWT secret file is empty: {key_path}")
    return key


class Settings:
    APP_NAME: str = os.getenv("APP_NAME", "CareBridge AI")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    DEBUG: bool = os.getenv("DEBUG", "True").lower() in ("true", "1", "yes")
    HOST: str = os.getenv("HOST", "127.0.0.1")
    PORT: int = int(os.getenv("PORT", "8000"))

    # SQLite stays in the backend folder unless an isolated local test path is set.
    DATABASE_PATH: Path = Path(
        os.getenv("CAREBRIDGE_DATABASE_PATH", str(BACKEND_DIR / "carebridge.db"))
    ).resolve()

    # JWT Authentication
    SECRET_KEY: str = _local_secret_key()
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
    )

    # Daily check-in email reminders
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "")
    SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "True").lower() in (
        "true",
        "1",
        "yes",
    )
    SMTP_USE_SSL: bool = os.getenv("SMTP_USE_SSL", "False").lower() in (
        "true",
        "1",
        "yes",
    )

    # Keep local frontends available even when an older .env has custom origins.
    _local_cors_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    _cors_raw: str = os.getenv("CORS_ORIGINS", "")
    CORS_ORIGINS: List[str] = list(
        dict.fromkeys(
            _local_cors_origins
            + [origin.strip() for origin in _cors_raw.split(",") if origin.strip()]
        )
    )


settings = Settings()
