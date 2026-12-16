from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database.db import Base


class SecurityAlert(Base):
    __tablename__ = "security_alerts"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(
        Integer,
        ForeignKey("interview_sessions.id"),
        nullable=False,
        index=True
    )

    application_id = Column(
        Integer,
        ForeignKey("interview_applications.id"),
        nullable=False,
        index=True
    )

    candidate_id = Column(
        Integer,
        ForeignKey("candidates.id"),
        nullable=True,
        index=True
    )

    recruiter_id = Column(
        Integer,
        ForeignKey("recruiters.id"),
        nullable=True,
        index=True
    )

    alert_type = Column(String(100), nullable=False, index=True)
    severity = Column(String(50), nullable=False, default="low")
    message = Column(String(1000), nullable=False)

    source = Column(String(50), nullable=False, default="browser")
    extra_data = Column(JSONB, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())