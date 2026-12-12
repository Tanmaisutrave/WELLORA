"""
Assessment schemas.
"""
from __future__ import annotations

from typing import Optional, List, Any
from pydantic import BaseModel


class AssessmentQuestionOut(BaseModel):
    id: int
    text: str
    options: Optional[List[dict]] = None

    model_config = {"from_attributes": True}


class AssessmentOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    type: str                       # assessment_type mapped to 'type'
    questions: List[AssessmentQuestionOut] = []
    estimated_minutes: int

    model_config = {"from_attributes": True}


class AnswerItem(BaseModel):
    question_id: int
    value: int


class SubmitAssessmentRequest(BaseModel):
    answers: List[AnswerItem]


class AssessmentResultOut(BaseModel):
    id: int
    assessment_id: int
    student_id: int
    score: float
    max_score: float
    interpretation: Optional[str] = None
    completed_at: str
    answers: Optional[Any] = None

    model_config = {"from_attributes": True}
