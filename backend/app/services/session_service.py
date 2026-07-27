from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.interview_application import InterviewApplication
from app.models.interview_session import InterviewSession
from app.models.candidate_answer import CandidateAnswer
from app.services.llm_client import generate_json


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
        session.current_question_index = next_index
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


def serialize_answers(answers: list[CandidateAnswer]) -> list[dict]:
    return [
        {
            "id": answer.id,
            "question_index": answer.question_index,
            "question_text": answer.question_text,
            "answer_text": answer.answer_text,
            "created_at": answer.created_at,
        }
        for answer in answers
    ]


def evaluate_interview_answers(
    application: InterviewApplication,
    answers: list[CandidateAnswer]
) -> dict:
    if not answers:
        return {
            "final_score": 0,
            "level": "Non évalué",
            "strengths": [],
            "weaknesses": ["Aucune réponse n’a été fournie."],
            "feedback": "Impossible d’évaluer l’entretien sans réponses.",
            "recommendation": "Le candidat doit compléter l’entretien."
        }

    answers_payload = [
        {
            "question": answer.question_text,
            "answer": answer.answer_text,
        }
        for answer in answers
    ]

    system_prompt = """
You are an HR technical interview evaluator.

Evaluate the candidate answers based on:
- relevance to the question
- technical correctness
- clarity
- structure
- ability to explain concepts
- motivation and learning potential

Return only valid JSON with this exact structure:
{
  "final_score": 0,
  "level": "Excellent | Bon | Moyen | Faible",
  "strengths": ["strength 1", "strength 2"],
  "weaknesses": ["weakness 1", "weakness 2"],
  "feedback": "clear feedback for the candidate or recruiter",
  "recommendation": "decision support recommendation"
}
"""

    user_prompt = f"""
Application mode: {application.mode}
Candidate name: {application.candidate_name}
Candidate email: {application.candidate_email}
Subject title: {application.subject_title}
Initial matching score: {application.match_score}
Initial compatibility level: {application.compatibility_level}

Matching summary:
{application.matching}

Candidate answers:
{answers_payload}

Evaluate the interview and return the JSON result.
"""

    try:
        result = generate_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=0.2
        )

        return {
            "final_score": result.get("final_score", 0),
            "level": result.get("level", "Non spécifié"),
            "strengths": result.get("strengths", []),
            "weaknesses": result.get("weaknesses", []),
            "feedback": result.get("feedback", ""),
            "recommendation": result.get("recommendation", "")
        }

    except Exception:
        return {
            "final_score": None,
            "level": "Évaluation indisponible",
            "strengths": [],
            "weaknesses": [],
            "feedback": "L’évaluation IA n’a pas pu être générée pour le moment.",
            "recommendation": "Réessayez plus tard."
        }


def get_interview_result(db: Session, session_id: int) -> dict | None:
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
    answers = get_session_answers(db, session_id)

    answers_payload = serialize_answers(answers)

    interview_completed = (
        session.status == "completed"
        or len(answers) >= len(questions)
    )

    if not interview_completed:
        return {
            "session_id": session.id,
            "application_id": application.id,
            "mode": application.mode,
            "session_status": session.status,
            "result_available": False,
            "message": "L’entretien n’est pas encore terminé.",
            "total_questions": len(questions),
            "answered_questions": len(answers),
            "answers": answers_payload,
            "evaluation": None,
        }

    if session.status != "completed":
        session.status = "completed"
        session.finished_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(session)

    evaluation = evaluate_interview_answers(
        application=application,
        answers=answers
    )

    return {
        "session_id": session.id,
        "application_id": application.id,
        "mode": application.mode,
        "session_status": session.status,
        "result_available": True,
        "candidate": {
            "id": application.candidate_id,
            "name": application.candidate_name,
            "email": application.candidate_email,
        },
        "subject": {
            "id": application.subject_id,
            "title": application.subject_title,
        },
        "matching": {
            "score": application.match_score,
            "compatibility_level": application.compatibility_level,
            "details": application.matching,
        },
        "total_questions": len(questions),
        "answered_questions": len(answers),
        "answers": answers_payload,
        "evaluation": evaluation,
        "started_at": session.started_at,
        "finished_at": session.finished_at,
    }