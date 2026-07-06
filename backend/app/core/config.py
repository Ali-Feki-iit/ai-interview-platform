import os
from pathlib import Path
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parents[2]
ENV_PATH = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_PATH, override=True)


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
        "llama-3.3-70b-versatile"
    )

    # Database
    DATABASE_URL: str | None = os.getenv("DATABASE_URL")

    # JWT Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev_secret_key")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
    )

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

    settings.UPLOAD_PATH.mkdir(
        parents=True,
        exist_ok=True
    )