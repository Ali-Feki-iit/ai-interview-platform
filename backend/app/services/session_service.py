from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.interview_application import InterviewApplication
from app.models.interview_session import InterviewSession
from app.models.candidate_answer import CandidateAnswer


def extract_questions(application: InterviewApplication) -> list[dict]:
    questions_data = application.questions or {}

    question_groups = [
        ("technical_questions", "Technique"),
        ("project_questions", "Projet"),
        ("missing_skill_questions", "Compétence à vérifier"),
        ("behavioral_questions", "Comportementale"),
        ("motivation_questions", "Motivation"),
    ]

    extracted_questions = []

    for key, category in question_groups:
        questions = questions_data.get(key, [])

        if isinstance(questions, list):
            for item in questions:
                if isinstance(item, dict):
                    question_text = item.get("question")
                else:
                    question_text = str(item)

                if question_text:
                    extracted_questions.append(
                        {
                            "category": category,
                            "question": question_text,
                        }
                    )

    return extracted_questions


def start_interview_session(db: Session, application_id: int) -> InterviewSession | None:
    application = (
        db.query(InterviewApplication)
        .filter(InterviewApplication.id == application_id)
        .first()
    )

    if not application:
        return None

    session = InterviewSession(
        application_id=application_id,
        status="in_progress",
        current_question_index=0,
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    return session


def get_current_question(db: Session, session_id: int) -> dict | None:
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id)
        .first()
    )

    if not session:
        return None

    application = (
        db.query(InterviewApplication)
        .filter(InterviewApplication.id == session.application_id)
        .first()
    )

    if not application:
        return None

    questions = extract_questions(application)

    if session.current_question_index >= len(questions):
        return {
            "session_id": session.id,
            "status": "completed",
            "message": "Toutes les questions ont été traitées.",
            "current_question": None,
            "current_question_index": session.current_question_index,
            "total_questions": len(questions),
        }

    current_question = questions[session.current_question_index]

    return {
        "session_id": session.id,
        "status": session.status,
        "current_question_index": session.current_question_index,
        "total_questions": len(questions),
        "category": current_question["category"],
        "question": current_question["question"],
    }


def save_candidate_answer(
    db: Session,
    session_id: int,
    answer_text: str
) -> dict | None:
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id)
        .first()
    )

    if not session:
        return None

    application = (
        db.query(InterviewApplication)
        .filter(InterviewApplication.id == session.application_id)
        .first()
    )

    if not application:
        return None

    questions = extract_questions(application)

    if session.current_question_index >= len(questions):
        session.status = "completed"
        session.finished_at = datetime.now(timezone.utc)
        db.commit()

        return {
            "status": "completed",
            "message": "La session est déjà terminée.",
        }

    current_question = questions[session.current_question_index]

    answer = CandidateAnswer(
        session_id=session.id,
        question_index=session.current_question_index,
        question_text=current_question["question"],
        answer_text=answer_text,
    )

    db.add(answer)

    next_index = session.current_question_index + 1

    if next_index >= len(questions):
        session.status = "completed"
        session.finished_at = datetime.now(timezone.utc)
    else:
        session.current_question_index = next_index

    db.commit()
    db.refresh(answer)
    db.refresh(session)

    return {
        "status": session.status,
        "saved_answer_id": answer.id,
        "answered_question_index": answer.question_index,
        "next_question_index": session.current_question_index,
        "total_questions": len(questions),
    }


def get_session_answers(db: Session, session_id: int):
    return (
        db.query(CandidateAnswer)
        .filter(CandidateAnswer.session_id == session_id)
        .order_by(CandidateAnswer.question_index.asc())
        .all()
    )