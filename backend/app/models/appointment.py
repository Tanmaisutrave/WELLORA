"""
Appointment model – covers face-to-face, chat, and live session booking.
"""
from __future__ import annotations

import enum
from typing import Optional
from sqlalchemy import String, Integer, Text, Enum as SAEnum, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class AppointmentType(str, enum.Enum):
    FACE_TO_FACE = "face-to-face"
    CHAT = "chat"
    LIVE = "live"


class AppointmentStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    RESCHEDULED = "rescheduled"


class Appointment(Base, TimestampMixin):
    __tablename__ = "appointments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    counsellor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("counsellor_profiles.id", ondelete="SET NULL"), nullable=True, index=True
    )
    appointment_type: Mapped[AppointmentType] = mapped_column(
        SAEnum(AppointmentType), nullable=False
    )
    status: Mapped[AppointmentStatus] = mapped_column(
        SAEnum(AppointmentStatus), default=AppointmentStatus.PENDING, nullable=False, index=True
    )
    appointment_date: Mapped[str] = mapped_column(String(10), nullable=False)   # YYYY-MM-DD
    appointment_time: Mapped[str] = mapped_column(String(5), nullable=False)    # HH:MM
    duration_minutes: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    student_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    counsellor_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="appointments", foreign_keys=[student_id]
    )
    counsellor: Mapped[Optional["CounsellorProfile"]] = relationship(
        "CounsellorProfile", back_populates="appointments", foreign_keys=[counsellor_id]
    )
    counselling_session: Mapped[Optional["CounsellingSession"]] = relationship(
        "CounsellingSession", back_populates="appointment", uselist=False
    )

    __table_args__ = (
        Index("ix_appointments_date_status", "appointment_date", "status"),
        Index("ix_appointments_student_status", "student_id", "status"),
        Index("ix_appointments_counsellor_date", "counsellor_id", "appointment_date"),
    )

    def __repr__(self) -> str:
        return f"<Appointment id={self.id} type={self.appointment_type} status={self.status}>"


from app.models.user import StudentProfile, CounsellorProfile  # noqa: E402
from app.models.counselling import CounsellingSession  # noqa: E402
