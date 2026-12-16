import pytest

from app.core.config import settings, validate_settings


def test_validate_settings_requires_secret_key(monkeypatch):
    monkeypatch.setattr(settings, "GROQ_API_KEY", "test-api-key")
    monkeypatch.setattr(
        settings,
        "DATABASE_URL",
        "postgresql+psycopg2://user:password@localhost/test",
    )
    monkeypatch.setattr(settings, "SECRET_KEY", "")

    with pytest.raises(RuntimeError, match="SECRET_KEY is missing"):
        validate_settings()
