"""
Activity and Achievement models.
Activities record student engagement across all platform services.
Counselling_participation category NEVER exposes clinical content.
"""
from __future__ import annotations

import enum
from typing import Optional, List
from sqlalchemy import String, Integer, Text, Enum as SAEnum, ForeignKey, Boolean, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class ActivityCategory(str, enum.Enum):
    SELF_HELP = "SELF_HELP"
    WORKSHOP = "WORKSHOP"
    TRAINING = "TRAINING"
    WELLBEING = "WELLBEING"
    COUNSELLING_PARTICIPATION = "COUNSELLING_PARTICIPATION"


class ActivityType(str, enum.Enum):
    APPOINTMENT = "appointment"
    WORKSHOP = "workshop"
    TRAINING = "training"
    SELF_HELP = "self-help"
    ASSESSMENT = "assessment"
    CHAT_SESSION = "chat-session"


class ActivityStatus(str, enum.Enum):
    COMPLETED = "completed"
    PENDING = "pending"
    IN_PROGRESS = "in-progress"
    CANCELLED = "cancelled"
    MISSED = "missed"


class Activity(Base, TimestampMixin):
    """
    Master activity catalogue entry — defines what an activity is.
    Student engagement is tracked via StudentActivity.
    """
    __tablename__ = "activities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    activity_type: Mapped[ActivityType] = mapped_column(SAEnum(ActivityType), nullable=False, index=True)
    category: Mapped[ActivityCategory] = mapped_column(SAEnum(ActivityCategory), nullable=False, index=True)
    # Points earned when this activity is completed
    points: Mapped[int] = mapped_column(Integer, default=0)
    # Whether a student can self-mark this as complete (self-help activities)
    is_self_completable: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    student_activities: Mapped[List["StudentActivity"]] = relationship(
        "StudentActivity", back_populates="activity", cascade="all, delete-orphan"
    )


class StudentActivity(Base, TimestampMixin):
    """
    Records one student's participation in one activity instance.
    related_id links to the specific appointment, workshop, training, etc.
    Students cannot modify records where is_self_completable = False.
    """
    __tablename__ = "student_activities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    activity_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("activities.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # Denormalised display fields (populated at creation for display without joins)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    activity_type: Mapped[ActivityType] = mapped_column(SAEnum(ActivityType), nullable=False, index=True)
    category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    status: Mapped[ActivityStatus] = mapped_column(
        SAEnum(ActivityStatus), default=ActivityStatus.PENDING, nullable=False, index=True
    )
    activity_date: Mapped[str] = mapped_column(String(10), nullable=False)   # YYYY-MM-DD
    duration_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    points_earned: Mapped[int] = mapped_column(Integer, default=0)
    # Reference to source record (appointment id, workshop id, etc.)
    related_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    # Whether this record was created by student self-reporting
    is_self_reported: Mapped[bool] = mapped_column(Boolean, default=False)

    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="student_activities"
    )
    activity: Mapped[Optional["Activity"]] = relationship(
        "Activity", back_populates="student_activities"
    )

    __table_args__ = (
        Index("ix_student_activities_student_date", "student_id", "activity_date"),
        Index("ix_student_activities_student_status", "student_id", "status"),
    )


class Achievement(Base, TimestampMixin):
    __tablename__ = "achievements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    icon: Mapped[str] = mapped_column(String(10), nullable=False)       # emoji
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    # Trigger condition as a simple expression (evaluated in service)
    trigger_type: Mapped[str] = mapped_column(String(50), nullable=False)
    trigger_value: Mapped[int] = mapped_column(Integer, default=1)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    student_achievements: Mapped[List["StudentAchievement"]] = relationship(
        "StudentAchievement", back_populates="achievement", cascade="all, delete-orphan"
    )


class StudentAchievement(Base, TimestampMixin):
    __tablename__ = "student_achievements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    achievement_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("achievements.id", ondelete="CASCADE"), nullable=False, index=True
    )
    earned_at: Mapped[str] = mapped_column(String(10), nullable=False)

    achievement: Mapped["Achievement"] = relationship(
        "Achievement", back_populates="student_achievements"
    )

    __table_args__ = (
        Index("ix_student_achievements_unique", "student_id", "achievement_id", unique=True),
    )


from app.models.user import StudentProfile  # noqa: E402
