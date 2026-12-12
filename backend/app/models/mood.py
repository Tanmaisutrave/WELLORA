"""
MoodEntry model for student wellbeing check-ins.
"""
from __future__ import annotations

from typing import Optional
from sqlalchemy import String, Integer, Text, ForeignKey, CheckConstraint, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class MoodEntry(Base, TimestampMixin):
    __tablename__ = "mood_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    entry_date: Mapped[str] = mapped_column(String(10), nullable=False)   # YYYY-MM-DD
    mood_level: Mapped[int] = mapped_column(Integer, nullable=False)      # 1–5
    mood_label: Mapped[str] = mapped_column(String(20), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Comma-separated factor tags
    factors: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    student: Mapped["StudentProfile"] = relationship("StudentProfile", back_populates="mood_entries")

    __table_args__ = (
        CheckConstraint("mood_level BETWEEN 1 AND 5", name="ck_mood_level_range"),
        Index("ix_mood_entries_student_date", "student_id", "entry_date"),
    )

    def __repr__(self) -> str:
        return f"<MoodEntry id={self.id} student={self.student_id} mood={self.mood_level}>"


from app.models.user import StudentProfile  # noqa: E402
