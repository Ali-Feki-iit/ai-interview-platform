from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database.db import Base


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)

    recruiter_id = Column(
        Integer,
        ForeignKey("recruiters.id"),
        nullable=False,
        index=True
    )

    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)

    subject_filename = Column(String(255), nullable=True)
    subject_analysis = Column(JSONB, nullable=True)

    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())