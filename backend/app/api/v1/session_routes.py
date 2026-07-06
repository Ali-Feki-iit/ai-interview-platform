from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.services.session_service import (
    start_interview_session,
    get_current_question,
    save_candidate_answer,
    get_session_answers,
)


router = APIRouter(
    prefix="/sessions",
    tags=["Interview Sessions"]
)


class AnswerRequest(BaseModel):
    answer_text: str


@router.post("/start/{application_id}")
def start_session(application_id: int, db: Session = Depends(get_db)):
    session = start_interview_session(db, application_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    return {
        "status": "success",
        "session_id": session.id,
        "application_id": session.application_id,
        "session_status": session.status,
        "current_question_index": session.current_question_index,
    }


@router.get("/{session_id}/current-question")
def current_question(session_id: int, db: Session = Depends(get_db)):
    question = get_current_question(db, session_id)

    if not question:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    return {
        "status": "success",
        "data": question,
    }


@router.post("/{session_id}/answer")
def submit_answer(
    session_id: int,
    request: AnswerRequest,
    db: Session = Depends(get_db)
):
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
def list_answers(session_id: int, db: Session = Depends(get_db)):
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