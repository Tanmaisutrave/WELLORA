"""
Workshop, WorkshopRegistration, and WorkshopAttendance models.
"""
from __future__ import annotations

import enum
from typing import Optional, List
from sqlalchemy import String, Integer, Text, Enum as SAEnum, ForeignKey, Boolean, JSON, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class WorkshopCategory(str, enum.Enum):
    STRESS_MANAGEMENT = "stress-management"
    MINDFULNESS = "mindfulness"
    RESILIENCE = "resilience"
    ANXIETY = "anxiety"
    RELATIONSHIPS = "relationships"
    CAREER_WELLNESS = "career-wellness"
    SLEEP = "sleep"
    NUTRITION = "nutrition"
    FITNESS = "fitness"


class WorkshopStatus(str, enum.Enum):
    UPCOMING = "upcoming"
    ONGOING = "ongoing"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class WorkshopMode(str, enum.Enum):
    IN_PERSON = "in-person"
    ONLINE = "online"
    HYBRID = "hybrid"


class RegistrationStatus(str, enum.Enum):
    REGISTERED = "registered"
    WAITLISTED = "waitlisted"
    ATTENDED = "attended"
    MISSED = "missed"
    CANCELLED = "cancelled"


class Workshop(Base, TimestampMixin):
    __tablename__ = "workshops"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    facilitator: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[WorkshopCategory] = mapped_column(SAEnum(WorkshopCategory), nullable=False, index=True)
    workshop_date: Mapped[str] = mapped_column(String(10), nullable=False)   # YYYY-MM-DD
    workshop_time: Mapped[str] = mapped_column(String(5), nullable=False)    # HH:MM
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    location: Mapped[str] = mapped_column(String(300), nullable=False)
    mode: Mapped[WorkshopMode] = mapped_column(SAEnum(WorkshopMode), nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    registered_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[WorkshopStatus] = mapped_column(
        SAEnum(WorkshopStatus), default=WorkshopStatus.UPCOMING, nullable=False, index=True
    )
    tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    registrations: Mapped[List["WorkshopRegistration"]] = relationship(
        "WorkshopRegistration", back_populates="workshop", cascade="all, delete-orphan"
    )
    attendances: Mapped[List["WorkshopAttendance"]] = relationship(
        "WorkshopAttendance", back_populates="workshop", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("ix_workshops_date_status", "workshop_date", "status"),
    )


class WorkshopRegistration(Base, TimestampMixin):
    __tablename__ = "workshop_registrations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    workshop_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("workshops.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[RegistrationStatus] = mapped_column(
        SAEnum(RegistrationStatus), default=RegistrationStatus.REGISTERED, nullable=False
    )
    registered_at: Mapped[str] = mapped_column(String(30), nullable=False)

    workshop: Mapped["Workshop"] = relationship("Workshop", back_populates="registrations")
    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="workshop_registrations"
    )

    __table_args__ = (
        Index("ix_workshop_registrations_unique", "workshop_id", "student_id", unique=True),
    )


class WorkshopAttendance(Base, TimestampMixin):
    __tablename__ = "workshop_attendance"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    workshop_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("workshops.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    attended: Mapped[bool] = mapped_column(Boolean, default=False)
    marked_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    marked_at: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)

    workshop: Mapped["Workshop"] = relationship("Workshop", back_populates="attendances")

    __table_args__ = (
        Index("ix_workshop_attendance_unique", "workshop_id", "student_id", unique=True),
    )


from app.models.user import StudentProfile  # noqa: E402
