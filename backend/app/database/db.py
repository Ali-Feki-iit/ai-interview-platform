from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from app.core.config import settings


if not settings.DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing in .env")


engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from app.models import security_alert  # noqa: F401
    from app.models import interview_application  # noqa: F401
    from app.models import interview_session  # noqa: F401
    from app.models import candidate_answer  # noqa: F401
    from app.models import subject  # noqa: F401
    from app.models import admin  # noqa: F401
    from app.models import recruiter  # noqa: F401
    from app.models import candidate  # noqa: F401

    Base.metadata.create_all(bind=engine)