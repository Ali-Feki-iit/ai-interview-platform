from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.recruiter import Recruiter
from app.models.subject import Subject
from app.services.auth_dependency import get_current_recruiter
from app.services.file_text_service import extract_text_from_subject_file
from app.services.recruiter_subject_service import analyze_recruiter_subject


router = APIRouter(
    prefix="/recruiter",
    tags=["Recruiter"]
)


@router.post("/subjects")
def import_subject_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_recruiter: Recruiter = Depends(get_current_recruiter)
):
    text, saved_filename = extract_text_from_subject_file(file)

    subject_analysis = analyze_recruiter_subject(text)

    title = subject_analysis.get("title") or file.filename or "Untitled subject"
    description = subject_analysis.get("summary")

    subject = Subject(
        recruiter_id=current_recruiter.id,
        title=title,
        description=description,
        subject_filename=saved_filename,
        subject_analysis=subject_analysis,
        is_active=True
    )

    db.add(subject)
    db.commit()
    db.refresh(subject)

    return {
        "status": "success",
        "message": "Subject imported and analyzed successfully",
        "subject": {
            "id": subject.id,
            "recruiter_id": subject.recruiter_id,
            "title": subject.title,
            "description": subject.description,
            "subject_filename": subject.subject_filename,
            "subject_analysis": subject.subject_analysis,
            "is_active": subject.is_active,
            "created_at": subject.created_at
        }
    }


@router.get("/subjects")
def list_my_subjects(
    db: Session = Depends(get_db),
    current_recruiter: Recruiter = Depends(get_current_recruiter)
):
    subjects = (
        db.query(Subject)
        .filter(Subject.recruiter_id == current_recruiter.id)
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
                "is_active": subject.is_active,
                "created_at": subject.created_at
            }
            for subject in subjects
        ]
    }


@router.patch("/subjects/{subject_id}/disable")
def disable_my_subject(
    subject_id: int,
    db: Session = Depends(get_db),
    current_recruiter: Recruiter = Depends(get_current_recruiter)
):
    subject = (
        db.query(Subject)
        .filter(
            Subject.id == subject_id,
            Subject.recruiter_id == current_recruiter.id
        )
        .first()
    )

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found"
        )

    subject.is_active = False
    db.commit()
    db.refresh(subject)

    return {
        "status": "success",
        "message": "Subject disabled successfully",
        "subject_id": subject.id
    }