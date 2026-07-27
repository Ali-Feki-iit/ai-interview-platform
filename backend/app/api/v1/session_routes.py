from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.models.candidate import Candidate
from app.models.interview_application import InterviewApplication
from app.models.interview_session import InterviewSession
from app.services.auth_dependency import get_current_candidate

from app.services.session_service import (
    start_interview_session,
    get_current_question,
    save_candidate_answer,
    get_session_answers,
    get_interview_result,
)


router = APIRouter(
    prefix="/sessions",
    tags=["Interview Sessions"]
)


MATCHING_THRESHOLD = 60


class AnswerRequest(BaseModel):
    answer_text: str


def has_questions(questions) -> bool:
    if not questions:
        return False

    if isinstance(questions, list):
        return len(questions) > 0

    if isinstance(questions, dict):
        return len(questions.keys()) > 0

    return False


def get_candidate_session(
    db: Session,
    session_id: int,
    current_candidate: Candidate
) -> InterviewSession:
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
            detail="You are not allowed to access this interview session"
        )

    return session


@router.post("/start/{application_id}")
def start_session(
    application_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    application = (
        db.query(InterviewApplication)
        .filter(InterviewApplication.id == application_id)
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
            detail="You are not allowed to start this interview"
        )

    if application.mode not in ["official", "training"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid application mode"
        )

    if not has_questions(application.questions):
        raise HTTPException(
            status_code=403,
            detail="Interview cannot start because no questions were generated"
        )

    if application.mode == "official":
        if application.match_score is None or application.match_score < MATCHING_THRESHOLD:
            raise HTTPException(
                status_code=403,
                detail="Interview not allowed because matching score is below the required threshold"
            )

    session = start_interview_session(db, application_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    return {
        "status": "success",
        "message": "Interview session started successfully",
        "session_id": session.id,
        "application_id": session.application_id,
        "session_status": session.status,
        "current_question_index": session.current_question_index,
        "mode": application.mode,
        "match_score": application.match_score,
    }


@router.get("/{session_id}/current-question")
def current_question(
    session_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    get_candidate_session(db, session_id, current_candidate)

    question = get_current_question(db, session_id)

    if not question:
        raise HTTPException(
            status_code=404,
            detail="Question not found"
        )

    return {
        "status": "success",
        "data": question,
    }


@router.post("/{session_id}/answer")
def submit_answer(
    session_id: int,
    request: AnswerRequest,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    get_candidate_session(db, session_id, current_candidate)

    if not request.answer_text.strip():
        raise HTTPException(
            status_code=400,
            detail="Answer text cannot be empty"
        )

    result = save_candidate_answer(
        db=db,
        session_id=session_id,
        answer_text=request.answer_text
    )

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return {
        "status": "success",
        "data": result,
    }


@router.get("/{session_id}/answers")
def list_answers(
    session_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    get_candidate_session(db, session_id, current_candidate)

    answers = get_session_answers(db, session_id)

    return {
        "status": "success",
        "count": len(answers),
        "answers": [
            {
                "id": answer.id,
                "question_index": answer.question_index,
                "question_text": answer.question_text,
                "answer_text": answer.answer_text,
                "created_at": answer.created_at,
            }
            for answer in answers
        ],
    }


@router.get("/{session_id}/result")
def session_result(
    session_id: int,
    db: Session = Depends(get_db),
    current_candidate: Candidate = Depends(get_current_candidate)
):
    get_candidate_session(db, session_id, current_candidate)

    result = get_interview_result(db, session_id)

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Session result not found"
        )

    return {
        "status": "success",
        "data": result
    }