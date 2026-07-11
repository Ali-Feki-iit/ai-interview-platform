from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.admin import Admin
from app.models.recruiter import Recruiter
from app.models.candidate import Candidate
from app.models.interview_application import InterviewApplication
from app.services.auth_dependency import get_current_admin
from app.services.security_service import hash_password
from app.models.subject import Subject
from app.services.security_service import hash_password


router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


class CreateRecruiterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    company: str


@router.get("/recruiters")
def list_recruiters(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    recruiters = db.query(Recruiter).order_by(Recruiter.id.desc()).all()

    return {
        "status": "success",
        "count": len(recruiters),
        "recruiters": [
            {
                "id": recruiter.id,
                "full_name": recruiter.full_name,
                "email": recruiter.email,
                "company": recruiter.company,
                "is_active": recruiter.is_active
            }
            for recruiter in recruiters
        ]
    }


@router.post("/recruiters")
def create_recruiter(
    request: CreateRecruiterRequest,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    existing_recruiter = (
        db.query(Recruiter)
        .filter(Recruiter.email == request.email)
        .first()
    )

    if existing_recruiter:
        raise HTTPException(
            status_code=400,
            detail="Recruiter with this email already exists"
        )

    recruiter = Recruiter(
        full_name=request.full_name,
        email=request.email,
        password_hash=hash_password(request.password),
        company=request.company,
        is_active=True
    )

    db.add(recruiter)
    db.commit()
    db.refresh(recruiter)

    return {
        "status": "success",
        "message": "Recruiter created successfully",
        "recruiter": {
            "id": recruiter.id,
            "full_name": recruiter.full_name,
            "email": recruiter.email,
            "company": recruiter.company,
            "is_active": recruiter.is_active
        }
    }


@router.get("/candidates")
def list_candidates(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    candidates = db.query(Candidate).order_by(Candidate.id.desc()).all()

    return {
        "status": "success",
        "count": len(candidates),
        "candidates": [
            {
                "id": candidate.id,
                "full_name": candidate.full_name,
                "email": candidate.email,
                "phone": candidate.phone,
                "is_active": candidate.is_active
            }
            for candidate in candidates
        ]
    }


@router.get("/subjects")
def list_existing_subjects(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    subjects = (
        db.query(Subject)
        .order_by(Subject.created_at.desc())
        .all()
    )

    return {
        "status": "success",
        "count": len(subjects),
        "subjects": [
            {
                "id": subject.id,
                "recruiter_id": subject.recruiter_id,
                "subject_title": subject.title,
                "description": subject.description,
                "subject_filename": subject.subject_filename,
                "is_active": subject.is_active,
                "created_at": subject.created_at
            }
            for subject in subjects
        ]
    }


@router.patch("/recruiters/{recruiter_id}/disable")
def disable_recruiter(
    recruiter_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    recruiter = (
        db.query(Recruiter)
        .filter(Recruiter.id == recruiter_id)
        .first()
    )

    if not recruiter:
        raise HTTPException(
            status_code=404,
            detail="Recruiter not found"
        )

    recruiter.is_active = False
    db.commit()
    db.refresh(recruiter)

    return {
        "status": "success",
        "message": "Recruiter disabled successfully",
        "recruiter_id": recruiter.id
    }