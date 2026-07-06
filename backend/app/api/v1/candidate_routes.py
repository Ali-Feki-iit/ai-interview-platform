from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.candidate import Candidate
from app.services.security_service import hash_password


router = APIRouter(
    prefix="/candidates",
    tags=["Candidates"]
)


class CandidateRegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    phone: str
    password: str


@router.post("/register")
def register_candidate(
    request: CandidateRegisterRequest,
    db: Session = Depends(get_db)
):
    existing_candidate = (
        db.query(Candidate)
        .filter(Candidate.email == request.email)
        .first()
    )

    if existing_candidate:
        raise HTTPException(
            status_code=400,
            detail="Candidate with this email already exists"
        )

    candidate = Candidate(
        full_name=request.full_name,
        email=request.email,
        phone=request.phone,
        password_hash=hash_password(request.password),
        is_active=True
    )

    db.add(candidate)
    db.commit()
    db.refresh(candidate)

    return {
        "status": "success",
        "message": "Candidate registered successfully",
        "candidate": {
            "id": candidate.id,
            "full_name": candidate.full_name,
            "email": candidate.email,
            "phone": candidate.phone,
            "is_active": candidate.is_active
        }
    }