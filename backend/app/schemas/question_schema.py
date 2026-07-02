from typing import Any
from pydantic import BaseModel


class QuestionRequest(BaseModel):
    cv_analysis: dict[str, Any]
    subject_analysis: dict[str, Any]
    match_result: dict[str, Any]