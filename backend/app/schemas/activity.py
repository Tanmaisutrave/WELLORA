"""
Activity and Achievement schemas.
"""
from __future__ import annotations

from typing import Optional, List
from pydantic import BaseModel


class ActivityOut(BaseModel):
    id: int
    student_id: int
    type: str               # activity_type → 'type'
    title: str
    description: Optional[str] = None
    status: str
    date: str               # activity_date → 'date'
    duration: Optional[int] = None
    category: Optional[str] = None
    related_id: Optional[str] = None
    points: int             # points_earned → 'points'
    created_at: str

    model_config = {"from_attributes": True}


class AchievementOut(BaseModel):
    id: int
    title: str
    description: str
    icon: str
    category: str
    earned_at: Optional[str] = None
    is_earned: bool

    model_config = {"from_attributes": True}


class MarkActivityCompleteRequest(BaseModel):
    """Student can only self-complete is_self_completable activities."""
    pass


class ActivitySummaryOut(BaseModel):
    total: int
    completed: int
    pending: int
    in_progress: int
    total_points: int
    weekly_data: List[dict] = []
    monthly_data: List[dict] = []


class AdminActivityStats(BaseModel):
    total_activities: int
    total_participation: int
    completion_rate: float
    by_category: List[dict] = []
    weekly_trend: List[dict] = []
    monthly_trend: List[dict] = []
