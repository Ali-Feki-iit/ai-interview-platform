import os
from pathlib import Path
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parents[2]
ENV_PATH = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_PATH)


class Settings:
    """
    Global application settings.
    All environment variables are loaded here.
    """

    # Project
    PROJECT_NAME: str = "AI Interview Platform"
    API_VERSION: str = "v1"

    # Groq API
    GROQ_API_KEY: str | None = os.getenv("GROQ_API_KEY")
    GROQ_MODEL: str = os.getenv(
        "GROQ_MODEL",
        "openai/gpt-oss-120b"
    )

    # Database
    DATABASE_URL: str | None = os.getenv("DATABASE_URL")

    # JWT Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
    )

    # Comma-separated browser origins allowed to call the API.
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ]

    # Files
    UPLOAD_FOLDER: str = os.getenv("UPLOAD_FOLDER", "uploads")
    UPLOAD_PATH: Path = BASE_DIR / UPLOAD_FOLDER

    # Upload security
    MAX_FILE_SIZE_MB: int = 10
    ALLOWED_EXTENSIONS: set[str] = {".pdf"}


settings = Settings()


def validate_settings() -> None:
    """
    Validate required settings before running the app.
    """

    if not settings.GROQ_API_KEY:
        raise RuntimeError(
            f"GROQ_API_KEY is missing. Checked .env path: {ENV_PATH}"
        )

    if not settings.DATABASE_URL:
        raise RuntimeError(
            f"DATABASE_URL is missing. Checked .env path: {ENV_PATH}"
        )

    if not settings.SECRET_KEY:
        raise RuntimeError(
            f"SECRET_KEY is missing. Set it in the environment or {ENV_PATH}."
        )

    if not settings.CORS_ORIGINS:
        raise RuntimeError("CORS_ORIGINS must contain at least one browser origin.")

    settings.UPLOAD_PATH.mkdir(
        parents=True,
        exist_ok=True
    )