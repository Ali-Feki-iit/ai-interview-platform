from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database.db import Base


class InterviewApplication(Base):
    __tablename__ = "interview_applications"

    id = Column(Integer, primary_key=True, index=True)

    cv_filename = Column(String(255), nullable=False)
    subject_filename = Column(String(255), nullable=False)

    candidate_name = Column(String(255), nullable=True)
    candidate_email = Column(String(255), nullable=True)

    subject_title = Column(String(500), nullable=True)

    match_score = Column(Integer, nullable=True)
    compatibility_level = Column(String(100), nullable=True)

    cv_analysis = Column(JSONB, nullable=False)
    subject_analysis = Column(JSONB, nullable=False)
    matching = Column(JSONB, nullable=False)
    questions = Column(JSONB, nullable=False)
    report = Column(JSONB, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())