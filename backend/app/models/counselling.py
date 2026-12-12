"""
CounsellingRequest, CounsellingSession, and CounsellingLocation models.
Sensitive clinical data is strictly separated from general activity records.
"""
from __future__ import annotations

import enum
from typing import Optional
from sqlalchemy import String, Integer, Text, Enum as SAEnum, ForeignKey, Boolean, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class RequestStatus(str, enum.Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class RequestType(str, enum.Enum):
    LIVE = "live"
    CHAT = "chat"
    FACE_TO_FACE = "face-to-face"


class SessionStatus(str, enum.Enum):
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


class CounsellingRequest(Base, TimestampMixin):
    """Initial support request raised by a student before a session is assigned."""
    __tablename__ = "counselling_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    counsellor_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("counsellor_profiles.id", ondelete="SET NULL"), nullable=True, index=True
    )
    request_type: Mapped[RequestType] = mapped_column(SAEnum(RequestType), nullable=False)
    status: Mapped[RequestStatus] = mapped_column(
        SAEnum(RequestStatus), default=RequestStatus.PENDING, nullable=False, index=True
    )
    # Non-clinical – just the student's stated reason for contact
    reason: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    is_urgent: Mapped[bool] = mapped_column(Boolean, default=False)

    # Relationships
    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="counselling_requests"
    )
    counsellor: Mapped[Optional["CounsellorProfile"]] = relationship("CounsellorProfile")
    counselling_session: Mapped[Optional["CounsellingSession"]] = relationship(
        "CounsellingSession", back_populates="request", uselist=False
    )

    __table_args__ = (
        Index("ix_counselling_requests_student_status", "student_id", "status"),
    )


class CounsellingSession(Base, TimestampMixin):
    """
    Active or completed counselling session.
    Clinical notes are stored here and are NEVER exposed through general analytics.
    Access is restricted to the assigned counsellor and the student only.
    """
    __tablename__ = "counselling_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    appointment_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True, unique=True
    )
    request_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("counselling_requests.id", ondelete="SET NULL"), nullable=True, unique=True
    )
    counsellor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("counsellor_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # Operational status (non-clinical — safe for participation tracking)
    status: Mapped[SessionStatus] = mapped_column(
        SAEnum(SessionStatus), default=SessionStatus.SCHEDULED, nullable=False, index=True
    )
    session_date: Mapped[str] = mapped_column(String(10), nullable=False)
    duration_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # CLINICAL DATA — restricted access, never included in analytics
    clinical_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships (counsellor-only access to clinical notes enforced at service layer)
    appointment: Mapped[Optional["Appointment"]] = relationship(
        "Appointment", back_populates="counselling_session"
    )
    request: Mapped[Optional["CounsellingRequest"]] = relationship(
        "CounsellingRequest", back_populates="counselling_session"
    )
    counsellor: Mapped["CounsellorProfile"] = relationship(
        "CounsellorProfile", back_populates="counselling_sessions"
    )


class CounsellingLocation(Base, TimestampMixin):
    """Campus counselling centre locations."""
    __tablename__ = "counselling_locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    building: Mapped[str] = mapped_column(String(200), nullable=False)
    floor: Mapped[str] = mapped_column(String(100), nullable=False)
    room: Mapped[str] = mapped_column(String(100), nullable=False)
    phone: Mapped[str] = mapped_column(String(50), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    hours: Mapped[str] = mapped_column(String(200), nullable=False)
    # Comma-separated counsellor names displayed at this location
    counsellor_names: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


from app.models.user import StudentProfile, CounsellorProfile  # noqa: E402
from app.models.appointment import Appointment  # noqa: E402
