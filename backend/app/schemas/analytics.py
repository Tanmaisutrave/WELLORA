"""
Analytics schemas – dynamic database-driven aggregates for Admin Dashboard & Analytics.
"""
from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel


class TrendDelta(BaseModel):
    value: Optional[float] = None
    label: str
    current: float
    previous: float


class DashboardTrends(BaseModel):
    students: TrendDelta
    sessions: TrendDelta
    workshops: TrendDelta
    wellbeing: TrendDelta


class AdminDashboardStats(BaseModel):
    total_students: int
    active_students: int
    total_counsellors: int
    total_sessions: int
    active_sessions: int
    total_counselling_requests: int
    cancelled_appointments: int
    activity_participation: int
    total_activities: int
    completed_activities: int
    total_workshops: int
    workshop_participants: int
    workshop_registrations: int
    workshop_attendance_count: int
    workshop_participation_rate: float
    total_trainings: int
    training_enrollments: int
    completed_trainings: int
    avg_training_progress: float
    pending_requests: int
    avg_wellbeing_score: float
    mood_entries_count: int
    avg_mood_score: Optional[float] = None
    assessment_submissions_count: int
    trends: DashboardTrends


class MonthlyEngagementPoint(BaseModel):
    month: str
    sessions: int
    workshops: int
    trainings: int
    selfHelp: int
    assessments: int


class ServiceUtilisationPoint(BaseModel):
    name: str
    value: float
    color: str
    count: int = 0


class CategoryActivityPoint(BaseModel):
    category: str
    count: int
    completed: int
    pending: int


class WeeklyEngagementPoint(BaseModel):
    week: str
    students: int
    activities: int


class WorkshopAttendancePoint(BaseModel):
    workshop: str
    capacity: int
    registered: int
    attended: int
    participation_rate: float


class TrainingProgressPoint(BaseModel):
    training: str
    enrolled: int
    inProgress: int
    completed: int
    notStarted: int
    avgProgress: float


class WellbeingDomainPoint(BaseModel):
    metric: str
    value: float
    sample_count: int


class CounsellingMonthlyPoint(BaseModel):
    month: str
    completed: int
    confirmed: int
    cancelled: int


class CounsellingMetrics(BaseModel):
    total_requests: int
    pending_appointments: int
    confirmed_appointments: int
    completed_sessions: int
    cancelled_appointments: int
    monthly_trend: List[CounsellingMonthlyPoint]


class MoodAggregatePoint(BaseModel):
    date: str
    avg_mood: float
    entries: int


class AnalyticsResponse(BaseModel):
    date_from: Optional[str] = None
    date_to: Optional[str] = None
    dashboard_stats: AdminDashboardStats
    monthly_engagement: List[MonthlyEngagementPoint]
    service_utilisation: List[ServiceUtilisationPoint]
    activity_by_category: List[CategoryActivityPoint]
    weekly_engagement_trend: List[WeeklyEngagementPoint]
    workshop_attendance: List[WorkshopAttendancePoint]
    training_progress: List[TrainingProgressPoint]
    wellbeing_domains: List[WellbeingDomainPoint]
    counselling_metrics: CounsellingMetrics
    mood_trend: List[MoodAggregatePoint]
