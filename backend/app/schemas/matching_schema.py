from typing import Any
from pydantic import BaseModel


class MatchRequest(BaseModel):
    cv_analysis: dict[str, Any]
    subject_analysis: dict[str, Any]