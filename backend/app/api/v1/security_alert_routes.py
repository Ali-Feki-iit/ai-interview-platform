from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.candidate import Candidate
from app.models.interview_application import InterviewApplication
from app.models.interview_session import InterviewSession
from app.services.auth_dependency import get_current_candidate
from app.services.security_alert_service import (
    compute_surveillance_summary,
    create_security_alert,
    get_session_security_alerts,
    serialize_security_alert,
)


router = APIRouter(
    prefix="/security-alerts",
    tags=["Security Alerts"]
)


class SecurityAlertCreateRequest(BaseModel):
    session_id: int
    alert_type: str
    severity: str = "low"
    message: str
    source: str = "browser"
    extra_data: dict | None = None


def get_candidate_application_from_session(
    db: Session,
    session_id: int,
    current_candidate: Candidate
) -> InterviewApplication:
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    application = (
        db.query(InterviewApplication)
        .filter(InterviewApplication.id == session.application_id)
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    if application.candidate_id != current_candidate.id:
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to send alerts for this session"
        )

    return application


@router.post("/")
def save_security_alert(
    request: SecurityAlertCreateRequest,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    allowed_severities = ["low", "medium", "high"]
    allowed_sources = ["browser", "computer_vision"]

    if request.severity not in allowed_severities:
        raise HTTPException(
            status_code=400,
            detail="Invalid severity. Use low, medium, or high."
        )

    if request.source not in allowed_sources:
        raise HTTPException(
            status_code=400,
            detail="Invalid source. Use browser or computer_vision."
        )

    get_candidate_application_from_session(
        db=db,
        session_id=request.session_id,
        current_candidate=current_candidate
    )

    alert = create_security_alert(
        db=db,
        session_id=request.session_id,
        alert_type=request.alert_type,
        severity=request.severity,
        message=request.message,
        source=request.source,
        extra_data=request.extra_data
    )

    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Could not save security alert"
        )

    return {
        "status": "success",
        "message": "Security alert saved successfully",
        "alert": serialize_security_alert(alert)
    }


@router.get("/sessions/{session_id}")
def list_my_session_security_alerts(
    session_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    get_candidate_application_from_session(
        db=db,
        session_id=session_id,
        current_candidate=current_candidate
    )

    alerts = get_session_security_alerts(
        db=db,
        session_id=session_id
    )

    return {
        "status": "success",
        "count": len(alerts),
        "surveillance_summary": compute_surveillance_summary(alerts),
        "alerts": [
            serialize_security_alert(alert)
            for alert in alerts
        ]
    }