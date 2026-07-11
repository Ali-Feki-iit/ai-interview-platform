from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.candidate import Candidate
from app.services.security_service import hash_password
from app.models.subject import Subject
from app.services.auth_dependency import get_current_candidate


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
@router.get("/subjects")
def list_available_subjects(
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    subjects = (
        db.query(Subject)
        .filter(Subject.is_active == True)
        .order_by(Subject.created_at.desc())
        .all()
    )

    return {
        "status": "success",
        "count": len(subjects),
        "subjects": [
            {
                "id": subject.id,
                "title": subject.title,
                "description": subject.description,
                "subject_filename": subject.subject_filename,
                "subject_analysis": subject.subject_analysis,
                "recruiter_id": subject.recruiter_id,
                "created_at": subject.created_at
            }
            for subject in subjects
        ]
    }