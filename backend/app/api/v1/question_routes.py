from fastapi import APIRouter

from app.schemas.question_schema import QuestionRequest
from app.services.question_service import generate_questions


router = APIRouter(
    prefix="/questions",
    tags=["Interview Questions"]
)


@router.post("/generate")
async def generate_interview_questions(
    data: QuestionRequest
):
    questions = generate_questions(
        cv_analysis=data.cv_analysis,
        subject_analysis=data.subject_analysis,
        match_result=data.match_result
    )

    return {
        "status": "success",
        "questions": questions
    }