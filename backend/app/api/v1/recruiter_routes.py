from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database.db import get_db

from app.models.recruiter import Recruiter
from app.models.subject import Subject
from app.models.interview_application import InterviewApplication
from app.models.interview_session import InterviewSession

from app.services.auth_dependency import get_current_recruiter
from app.services.file_text_service import extract_text_from_subject_file
from app.services.recruiter_subject_service import analyze_recruiter_subject
from app.services.session_service import get_interview_result
from app.services.security_alert_service import (
    compute_surveillance_summary,
    get_application_security_alerts,
    serialize_security_alert,
)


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


@router.get("/applications")
def list_my_applications(
    db: Session = Depends(get_db),
    current_recruiter: Recruiter = Depends(get_current_recruiter)
):
    applications = (
        db.query(InterviewApplication)
        .filter(
            InterviewApplication.recruiter_id == current_recruiter.id,
            InterviewApplication.mode == "official"
        )
        .order_by(InterviewApplication.created_at.desc())
        .all()
    )

    return {
        "status": "success",
        "count": len(applications),
        "applications": [
            {
                "id": application.id,
                "candidate_id": application.candidate_id,
                "candidate_name": application.candidate_name,
                "candidate_email": application.candidate_email,
                "subject_id": application.subject_id,
                "subject_title": application.subject_title,
                "match_score": application.match_score,
                "compatibility_level": application.compatibility_level,
                "mode": application.mode,
                "created_at": application.created_at
            }
            for application in applications
        ]
    }


@router.get("/applications/{application_id}")
def get_my_application_detail(
    application_id: int,
    db: Session = Depends(get_db),
    current_recruiter: Recruiter = Depends(get_current_recruiter)
):
    application = (
        db.query(InterviewApplication)
        .filter(
            InterviewApplication.id == application_id,
            InterviewApplication.recruiter_id == current_recruiter.id,
            InterviewApplication.mode == "official"
        )
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    latest_session = (
        db.query(InterviewSession)
        .filter(InterviewSession.application_id == application.id)
        .order_by(InterviewSession.id.desc())
        .first()
    )

    interview_result = None

    if latest_session:
        interview_result = get_interview_result(
            db=db,
            session_id=latest_session.id
        )

    security_alerts = get_application_security_alerts(
        db=db,
        application_id=application.id
    )

    surveillance_summary = compute_surveillance_summary(
        security_alerts
    )

    return {
        "status": "success",
        "application": {
            "id": application.id,
            "candidate_id": application.candidate_id,
            "candidate_name": application.candidate_name,
            "candidate_email": application.candidate_email,
            "subject_id": application.subject_id,
            "subject_title": application.subject_title,
            "match_score": application.match_score,
            "compatibility_level": application.compatibility_level,
            "mode": application.mode,

            "cv_analysis": application.cv_analysis,
            "subject_analysis": application.subject_analysis,
            "matching": application.matching,
            "questions": application.questions,
            "report": application.report,

            "created_at": application.created_at,

            "latest_session": {
                "id": latest_session.id,
                "status": latest_session.status,
                "current_question_index": latest_session.current_question_index,
                "started_at": latest_session.started_at,
                "finished_at": latest_session.finished_at,
            } if latest_session else None,

            "interview_result": interview_result,

            "security_alerts": [
                serialize_security_alert(alert)
                for alert in security_alerts
            ],

            "surveillance_summary": surveillance_summary
        }
    }