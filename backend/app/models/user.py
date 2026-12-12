"""
User, StudentProfile, and CounsellorProfile models.
"""
from __future__ import annotations

import enum
from typing import Optional, List

from sqlalchemy import (
    String, Boolean, Integer, Float, Text, Enum as SAEnum,
    ForeignKey, Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class UserRole(str, enum.Enum):
    STUDENT = "student"
    COUNSELLOR = "counsellor"
    ADMIN = "admin"


class AvailabilityStatus(str, enum.Enum):
    AVAILABLE = "available"
    BUSY = "busy"
    OFFLINE = "offline"


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(SAEnum(UserRole), nullable=False, index=True)
    avatar: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Notification preferences (stored as simple flags)
    notif_appointments: Mapped[bool] = mapped_column(Boolean, default=True)
    notif_workshops: Mapped[bool] = mapped_column(Boolean, default=True)
    notif_trainings: Mapped[bool] = mapped_column(Boolean, default=True)
    notif_reminders: Mapped[bool] = mapped_column(Boolean, default=True)
    notif_system: Mapped[bool] = mapped_column(Boolean, default=True)
    notif_email: Mapped[bool] = mapped_column(Boolean, default=False)

    # Privacy preferences
    privacy_share_anonymous: Mapped[bool] = mapped_column(Boolean, default=True)
    privacy_allow_reminders: Mapped[bool] = mapped_column(Boolean, default=True)
    privacy_include_in_reports: Mapped[bool] = mapped_column(Boolean, default=True)

    # Relationships
    student_profile: Mapped[Optional["StudentProfile"]] = relationship(
        "StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    counsellor_profile: Mapped[Optional["CounsellorProfile"]] = relationship(
        "CounsellorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    refresh_tokens: Mapped[List["RefreshToken"]] = relationship(
        "RefreshToken", back_populates="user", cascade="all, delete-orphan"
    )
    notifications: Mapped[List["Notification"]] = relationship(
        "Notification", back_populates="user", cascade="all, delete-orphan",
        foreign_keys="[Notification.user_id]"
    )
    audit_logs: Mapped[List["AuditLog"]] = relationship(
        "AuditLog", back_populates="actor", cascade="all, delete-orphan",
        foreign_keys="[AuditLog.actor_id]"
    )

    __table_args__ = (
        Index("ix_users_email_role", "email", "role"),
    )

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email} role={self.role}>"


class StudentProfile(Base, TimestampMixin):
    __tablename__ = "student_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    student_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    department: Mapped[str] = mapped_column(String(100), nullable=False)
    year_of_study: Mapped[str] = mapped_column(String(50), nullable=False)
    wellbeing_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="student_profile")
    appointments: Mapped[List["Appointment"]] = relationship(
        "Appointment", back_populates="student", cascade="all, delete-orphan",
        foreign_keys="[Appointment.student_id]"
    )
    mood_entries: Mapped[List["MoodEntry"]] = relationship(
        "MoodEntry", back_populates="student", cascade="all, delete-orphan"
    )
    assessment_responses: Mapped[List["AssessmentResponse"]] = relationship(
        "AssessmentResponse", back_populates="student", cascade="all, delete-orphan"
    )
    workshop_registrations: Mapped[List["WorkshopRegistration"]] = relationship(
        "WorkshopRegistration", back_populates="student", cascade="all, delete-orphan"
    )
    training_enrollments: Mapped[List["TrainingEnrollment"]] = relationship(
        "TrainingEnrollment", back_populates="student", cascade="all, delete-orphan"
    )
    student_activities: Mapped[List["StudentActivity"]] = relationship(
        "StudentActivity", back_populates="student", cascade="all, delete-orphan"
    )
    certificates: Mapped[List["Certificate"]] = relationship(
        "Certificate", back_populates="student", cascade="all, delete-orphan"
    )
    chat_conversations: Mapped[List["ChatConversation"]] = relationship(
        "ChatConversation", back_populates="student", cascade="all, delete-orphan",
        foreign_keys="[ChatConversation.student_id]"
    )
    counselling_requests: Mapped[List["CounsellingRequest"]] = relationship(
        "CounsellingRequest", back_populates="student", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<StudentProfile id={self.id} student_number={self.student_number}>"


class CounsellorProfile(Base, TimestampMixin):
    __tablename__ = "counsellor_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    bio: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    experience_years: Mapped[int] = mapped_column(Integer, default=0)
    # Stored as comma-separated strings for simplicity
    qualifications: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    specialisations: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    languages: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    office_location: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    availability_status: Mapped[AvailabilityStatus] = mapped_column(
        SAEnum(AvailabilityStatus), default=AvailabilityStatus.AVAILABLE
    )
    rating: Mapped[float] = mapped_column(Float, default=0.0)
    total_sessions: Mapped[int] = mapped_column(Integer, default=0)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="counsellor_profile")
    appointments: Mapped[List["Appointment"]] = relationship(
        "Appointment", back_populates="counsellor",
        foreign_keys="[Appointment.counsellor_id]"
    )
    chat_conversations: Mapped[List["ChatConversation"]] = relationship(
        "ChatConversation", back_populates="counsellor",
        foreign_keys="[ChatConversation.counsellor_id]"
    )
    counselling_sessions: Mapped[List["CounsellingSession"]] = relationship(
        "CounsellingSession", back_populates="counsellor"
    )
    availability_rules: Mapped[List["CounsellorAvailability"]] = relationship(
        "CounsellorAvailability", back_populates="counsellor", cascade="all, delete-orphan"
    )
    unavailable_dates: Mapped[List["CounsellorUnavailableDate"]] = relationship(
        "CounsellorUnavailableDate", back_populates="counsellor", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<CounsellorProfile id={self.id} title={self.title}>"


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token_hash: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    expires_at: Mapped[str] = mapped_column(String(30), nullable=False)   # ISO string
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(String(30), nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="refresh_tokens")


# Avoid circular import by importing related models for type checking only
from app.models.appointment import Appointment  # noqa: E402
from app.models.mood import MoodEntry  # noqa: E402
from app.models.assessment import AssessmentResponse  # noqa: E402
from app.models.workshop import WorkshopRegistration  # noqa: E402
from app.models.training import TrainingEnrollment, Certificate  # noqa: E402
from app.models.activity import StudentActivity  # noqa: E402
from app.models.chat import ChatConversation  # noqa: E402
from app.models.counselling import CounsellingRequest, CounsellingSession  # noqa: E402
from app.models.notification import Notification  # noqa: E402
from app.models.audit import AuditLog  # noqa: E402
