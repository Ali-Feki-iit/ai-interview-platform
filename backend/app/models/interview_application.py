from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database.db import Base


class InterviewApplication(Base):
    __tablename__ = "interview_applications"

    id = Column(Integer, primary_key=True, index=True)

    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=True, index=True)
    recruiter_id = Column(Integer, ForeignKey("recruiters.id"), nullable=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=True, index=True)

    # official = candidature réelle sur un sujet recruteur
    # training = entraînement libre avec sujet importé par le candidat
    mode = Column(String(50), nullable=False, default="training")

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