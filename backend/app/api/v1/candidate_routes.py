from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from groq import RateLimitError
from fastapi.responses import FileResponse
from app.core.config import settings
from app.database.db import get_db

from app.models.candidate import Candidate
from app.models.subject import Subject
from app.models.interview_application import InterviewApplication

from app.services.security_service import hash_password
from app.services.auth_dependency import get_current_candidate
from app.services.file_text_service import extract_text_from_subject_file

from app.services.cv_service import analyze_cv
from app.services.matching_service import match_cv_subject
from app.services.question_service import generate_questions
from app.services.report_service import generate_recruiter_report


router = APIRouter(
    prefix="/candidates",
    tags=["Candidates"]
)


MATCHING_THRESHOLD = 60


def extract_match_score(matching: dict) -> int:
    score = (
        matching.get("score")
        or matching.get("match_score")
        or matching.get("matching_score")
        or matching.get("compatibility_score")
        or 0
    )

    if isinstance(score, str):
        score = score.replace("%", "").strip()

    try:
        return int(float(score))
    except (TypeError, ValueError):
        return 0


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

@router.get("/subjects/{subject_id}/file")
def get_subject_file(
    subject_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    subject = (
        db.query(Subject)
        .filter(
            Subject.id == subject_id,
            Subject.is_active == True
        )
        .first()
    )

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found or inactive"
        )

    if not subject.subject_filename:
        raise HTTPException(
            status_code=404,
            detail="Subject file not found"
        )

    file_path = settings.UPLOAD_PATH / "subjects" / subject.subject_filename

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Subject file does not exist on server"
        )

    extension = file_path.suffix.lower()

    if extension == ".pdf":
        media_type = "application/pdf"
        content_disposition_type = "inline"
    else:
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        content_disposition_type = "attachment"

    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=f"subject_{subject.id}{extension}",
        content_disposition_type=content_disposition_type
    )
@router.post("/subjects/{subject_id}/apply")
def apply_to_official_subject(
    subject_id: int,
    cv_file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    subject = (
        db.query(Subject)
        .filter(
            Subject.id == subject_id,
            Subject.is_active == True
        )
        .first()
    )

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found or inactive"
        )

    if not subject.subject_analysis:
        raise HTTPException(
            status_code=400,
            detail="This subject has no analysis. Please ask the recruiter to re-import it."
        )

    cv_text, saved_cv_filename = extract_text_from_subject_file(cv_file)

    cv_analysis = analyze_cv(cv_text)
    subject_analysis = subject.subject_analysis

    matching = match_cv_subject(
        cv_analysis=cv_analysis,
        subject_analysis=subject_analysis
    )

    match_score = extract_match_score(matching)
    interview_allowed = match_score >= MATCHING_THRESHOLD

    if interview_allowed:
        try:
            questions = generate_questions(
                cv_analysis=cv_analysis,
                subject_analysis=subject_analysis,
                match_result=matching
            )
        except RateLimitError:
            raise HTTPException(
                status_code=429,
                detail="Limite Groq atteinte pendant la génération des questions. Réessayez dans quelques secondes."
            )

        try:
            report = generate_recruiter_report(
                cv_analysis=cv_analysis,
                subject_analysis=subject_analysis,
                matching=matching,
                questions=questions
            )
        except RateLimitError:
            report = {
                "status": "partial_report",
                "message": "The application was created, but the recruiter report could not be generated because the AI provider rate limit was reached.",
                "recommendation": "Retry report generation later.",
                "matching_summary": matching
            }
    else:
        questions = {}
        report = {
            "status": "matching_rejected",
            "message": "Matching score is below the required threshold. Interview is not allowed.",
            "threshold": MATCHING_THRESHOLD,
            "match_score": match_score,
            "matching_summary": matching
        }

    application = InterviewApplication(
        candidate_id=current_candidate.id,
        recruiter_id=subject.recruiter_id,
        subject_id=subject.id,
        mode="official",

        cv_filename=saved_cv_filename,
        subject_filename=subject.subject_filename or "official_subject",

        candidate_name=current_candidate.full_name,
        candidate_email=current_candidate.email,

        subject_title=subject.title,

        match_score=match_score,
        compatibility_level=(
            matching.get("compatibility_level")
            or matching.get("niveau_compatibilite")
        ),

        cv_analysis=cv_analysis,
        subject_analysis=subject_analysis,
        matching=matching,
        questions=questions,
        report=report
    )

    db.add(application)
    db.commit()
    db.refresh(application)

    return {
        "status": "success",
        "message": "Official application created successfully",
        "application_id": application.id,
        "mode": application.mode,
        "match_score": match_score,
        "matching_threshold": MATCHING_THRESHOLD,
        "interview_allowed": interview_allowed,
        "candidate": {
            "id": current_candidate.id,
            "full_name": current_candidate.full_name,
            "email": current_candidate.email
        },
        "subject": {
            "id": subject.id,
            "title": subject.title,
            "recruiter_id": subject.recruiter_id
        },
        "matching": matching,
        "questions": questions,
        "report": report
    }