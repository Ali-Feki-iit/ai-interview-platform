from sqlalchemy import Column, Integer, String, Boolean

from app.database.db import Base


class Recruiter(Base):
    __tablename__ = "recruiters"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    company = Column(String(255), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)