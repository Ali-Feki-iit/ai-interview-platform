from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.db import Base


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)

    application_id = Column(
        Integer,
        ForeignKey("interview_applications.id"),
        nullable=False,
        index=True
    )

    status = Column(String(50), nullable=False, default="in_progress")
    current_question_index = Column(Integer, nullable=False, default=0)

    started_at = Column(DateTime(timezone=True), server_default=func.now())
    finished_at = Column(DateTime(timezone=True), nullable=True)

    application = relationship("InterviewApplication")
    answers = relationship(
        "CandidateAnswer",
        back_populates="session",
        cascade="all, delete-orphan"
    )