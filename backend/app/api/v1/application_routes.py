from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.services.application_service import (
    get_all_applications,
    get_application_by_id
)


router = APIRouter(
    prefix="/applications",
    tags=["Applications"]
)


@router.get("/")
def list_applications(db: Session = Depends(get_db)):
    applications = get_all_applications(db)

    return {
        "status": "success",
        "count": len(applications),
        "applications": [
            {
                "id": app.id,
                "candidate_name": app.candidate_name,
                "candidate_email": app.candidate_email,
                "subject_title": app.subject_title,
                "match_score": app.match_score,
                "compatibility_level": app.compatibility_level,
                "created_at": app.created_at
            }
            for app in applications
        ]
    }


@router.get("/{application_id}")
def get_application(application_id: int, db: Session = Depends(get_db)):
    application = get_application_by_id(db, application_id)

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    return {
        "status": "success",
        "application": {
            "id": application.id,
            "cv_filename": application.cv_filename,
            "subject_filename": application.subject_filename,
            "candidate_name": application.candidate_name,
            "candidate_email": application.candidate_email,
            "subject_title": application.subject_title,
            "match_score": application.match_score,
            "compatibility_level": application.compatibility_level,
            "cv_analysis": application.cv_analysis,
            "subject_analysis": application.subject_analysis,
            "matching": application.matching,
            "questions": application.questions,
            "report": application.report,
            "created_at": application.created_at
        }
    }