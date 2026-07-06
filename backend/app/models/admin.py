from sqlalchemy import Column, String

from app.database.db import Base


class Admin(Base):
    __tablename__ = "admins"

    name = Column(String(255), primary_key=True, nullable=False)
    password_hash = Column(String(255), nullable=False)