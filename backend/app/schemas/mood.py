"""
Mood entry schemas.
"""
from __future__ import annotations

from typing import Optional, List
from pydantic import BaseModel, field_validator


MOOD_LABELS = {1: "Very Low", 2: "Low", 3: "Okay", 4: "Good", 5: "Excellent"}


class MoodEntryOut(BaseModel):
    id: int
    student_id: int
    date: str
    mood: int
    label: str
    notes: Optional[str] = None
    factors: List[str] = []

    model_config = {"from_attributes": True}


class CreateMoodEntryRequest(BaseModel):
    date: str
    mood: int
    notes: Optional[str] = None
    factors: Optional[List[str]] = None

    @field_validator("mood")
    @classmethod
    def mood_range(cls, v: int) -> int:
        if v not in (1, 2, 3, 4, 5):
            raise ValueError("Mood must be between 1 and 5.")
        return v


class MoodTrendPoint(BaseModel):
    date: str
    mood: int
    label: str
