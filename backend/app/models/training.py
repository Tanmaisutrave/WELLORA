"""
Training, TrainingEnrollment, TrainingProgress, and Certificate models.
"""
from __future__ import annotations

import enum
from typing import Optional, List
from sqlalchemy import String, Integer, Text, Enum as SAEnum, ForeignKey, Boolean, JSON, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class TrainingCategory(str, enum.Enum):
    MENTAL_HEALTH_LITERACY = "mental-health-literacy"
    PEER_SUPPORT = "peer-support"
    CRISIS_RESPONSE = "crisis-response"
    MINDFULNESS_FACILITATOR = "mindfulness-facilitator"
    WELLNESS_COACHING = "wellness-coaching"
    LEADERSHIP = "leadership"


class TrainingLevel(str, enum.Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class TrainingStatus(str, enum.Enum):
    UPCOMING = "upcoming"
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class EnrollmentStatus(str, enum.Enum):
    ENROLLED = "enrolled"
    IN_PROGRESS = "in-progress"
    COMPLETED = "completed"
    DROPPED = "dropped"


class Training(Base, TimestampMixin):
    __tablename__ = "trainings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[TrainingCategory] = mapped_column(
        SAEnum(TrainingCategory), nullable=False, index=True
    )
    instructor: Mapped[str] = mapped_column(String(300), nullable=False)
    duration_hours: Mapped[int] = mapped_column(Integer, nullable=False)
    module_count: Mapped[int] = mapped_column(Integer, nullable=False)
    level: Mapped[TrainingLevel] = mapped_column(SAEnum(TrainingLevel), nullable=False)
    enrolled_count: Mapped[int] = mapped_column(Integer, default=0)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    start_date: Mapped[str] = mapped_column(String(10), nullable=False)
    end_date: Mapped[str] = mapped_column(String(10), nullable=False)
    status: Mapped[TrainingStatus] = mapped_column(
        SAEnum(TrainingStatus), default=TrainingStatus.UPCOMING, nullable=False, index=True
    )
    tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    enrollments: Mapped[List["TrainingEnrollment"]] = relationship(
        "TrainingEnrollment", back_populates="training", cascade="all, delete-orphan"
    )
    progress_records: Mapped[List["TrainingProgress"]] = relationship(
        "TrainingProgress", back_populates="training", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("ix_trainings_status_category", "status", "category"),
    )


class TrainingEnrollment(Base, TimestampMixin):
    __tablename__ = "training_enrollments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    training_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("trainings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[EnrollmentStatus] = mapped_column(
        SAEnum(EnrollmentStatus), default=EnrollmentStatus.ENROLLED, nullable=False
    )
    enrolled_date: Mapped[str] = mapped_column(String(10), nullable=False)
    completed_date: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    certificate_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("certificates.id", ondelete="SET NULL"), nullable=True
    )

    training: Mapped["Training"] = relationship("Training", back_populates="enrollments")
    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="training_enrollments"
    )
    certificate: Mapped[Optional["Certificate"]] = relationship("Certificate")

    __table_args__ = (
        Index("ix_training_enrollments_unique", "training_id", "student_id", unique=True),
    )


class TrainingProgress(Base, TimestampMixin):
    __tablename__ = "training_progress"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    training_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("trainings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    completed_modules: Mapped[int] = mapped_column(Integer, default=0)
    total_modules: Mapped[int] = mapped_column(Integer, nullable=False)
    last_accessed: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)

    training: Mapped["Training"] = relationship("Training", back_populates="progress_records")

    __table_args__ = (
        Index("ix_training_progress_unique", "training_id", "student_id", unique=True),
    )


class Certificate(Base, TimestampMixin):
    __tablename__ = "certificates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    training_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("trainings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    certificate_number: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    issued_date: Mapped[str] = mapped_column(String(10), nullable=False)
    is_valid: Mapped[bool] = mapped_column(Boolean, default=True)

    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="certificates"
    )

    __table_args__ = (
        Index("ix_certificates_student_training", "student_id", "training_id"),
    )


from app.models.user import StudentProfile  # noqa: E402
