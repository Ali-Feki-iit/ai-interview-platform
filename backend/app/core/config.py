import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file
load_dotenv()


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

    # Files
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    UPLOAD_FOLDER: str = os.getenv("UPLOAD_FOLDER", "uploads")
    UPLOAD_PATH: Path = BASE_DIR / UPLOAD_FOLDER

    # Security
    MAX_FILE_SIZE_MB: int = 10
    ALLOWED_EXTENSIONS: set[str] = {".pdf"}
    DATABASE_URL: str | None = os.getenv("DATABASE_URL")


settings = Settings()


def validate_settings() -> None:
    """
    Validate required settings before running the app.
    """

    if not settings.GROQ_API_KEY:
        raise RuntimeError(
            "GROQ_API_KEY is missing. Please add it to your .env file."
        )

    settings.UPLOAD_PATH.mkdir(
        parents=True,
        exist_ok=True
    )