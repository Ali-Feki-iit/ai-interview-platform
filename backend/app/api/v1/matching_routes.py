from fastapi import APIRouter

from app.schemas.matching_schema import MatchRequest
from app.services.matching_service import match_cv_subject


router = APIRouter(
    prefix="/matching",
    tags=["CV Subject Matching"]
)


@router.post("/cv-subject")
async def matching_cv_subject(
    data: MatchRequest
):
    result = match_cv_subject(
        cv_analysis=data.cv_analysis,
        subject_analysis=data.subject_analysis
    )

    return {
        "status": "success",
        "matching": result
    }