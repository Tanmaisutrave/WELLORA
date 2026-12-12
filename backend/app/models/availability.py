"""
Counsellor weekly availability and unavailable dates (leave days) models.
"""
from __future__ import annotations

import enum
from typing import Optional

from sqlalchemy import (
    Boolean,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class AvailabilityPeriod(str, enum.Enum):
    MORNING = "morning"
    AFTERNOON = "afternoon"
    EVENING = "evening"


class CounsellorAvailability(Base, TimestampMixin):
    """
    Stores one weekday/period rule for a counsellor's recurring weekly schedule.
    day_of_week follows Python weekday(): 0=Monday .. 6=Sunday.
    """
    __tablename__ = "counsellor_availability"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    counsellor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("counsellor_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False)  # 0..6
    period: Mapped[AvailabilityPeriod] = mapped_column(
        SAEnum(AvailabilityPeriod, values_callable=lambda e: [m.value for m in e]),
        nullable=False,
    )
    start_time: Mapped[str] = mapped_column(String(5), nullable=False)   # HH:MM
    end_time: Mapped[str] = mapped_column(String(5), nullable=False)     # HH:MM
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), default="UTC", nullable=False)

    counsellor: Mapped["CounsellorProfile"] = relationship(
        "CounsellorProfile", back_populates="availability_rules"
    )

    __table_args__ = (
        UniqueConstraint("counsellor_id", "day_of_week", "period", name="uq_counsellor_day_period"),
        Index("ix_counsellor_availability_lookup", "counsellor_id", "day_of_week", "is_active"),
    )


class CounsellorUnavailableDate(Base, TimestampMixin):
    """Specific calendar dates when a counsellor is unavailable (leave / off)."""
    __tablename__ = "counsellor_unavailable_dates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    counsellor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("counsellor_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    unavailable_date: Mapped[str] = mapped_column(String(10), nullable=False, index=True)  # YYYY-MM-DD
    reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    counsellor: Mapped["CounsellorProfile"] = relationship(
        "CounsellorProfile", back_populates="unavailable_dates"
    )

    __table_args__ = (
        UniqueConstraint("counsellor_id", "unavailable_date", name="uq_counsellor_unavailable_date"),
    )


from app.models.user import CounsellorProfile  # noqa: E402
