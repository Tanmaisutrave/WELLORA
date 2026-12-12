"""
Assessment, AssessmentQuestion, and AssessmentResponse models.
"""
from __future__ import annotations

import enum
from typing import Optional, List
from sqlalchemy import String, Integer, Text, Float, Enum as SAEnum, ForeignKey, Boolean, JSON, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class AssessmentType(str, enum.Enum):
    PHQ9 = "phq9"
    GAD7 = "gad7"
    WELLBEING = "wellbeing"
    STRESS = "stress"
    CUSTOM = "custom"


class Assessment(Base, TimestampMixin):
    __tablename__ = "assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    assessment_type: Mapped[AssessmentType] = mapped_column(SAEnum(AssessmentType), nullable=False)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=5)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    questions: Mapped[List["AssessmentQuestion"]] = relationship(
        "AssessmentQuestion", back_populates="assessment",
        cascade="all, delete-orphan", order_by="AssessmentQuestion.order"
    )
    responses: Mapped[List["AssessmentResponse"]] = relationship(
        "AssessmentResponse", back_populates="assessment", cascade="all, delete-orphan"
    )


class AssessmentQuestion(Base):
    __tablename__ = "assessment_questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assessment_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    text: Mapped[str] = mapped_column(Text, nullable=False)
    order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    # JSON: [{"value": 0, "label": "Not at all"}, ...]
    options: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)

    assessment: Mapped["Assessment"] = relationship("Assessment", back_populates="questions")


class AssessmentResponse(Base, TimestampMixin):
    """A single completed assessment by a student."""
    __tablename__ = "assessment_responses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assessment_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    score: Mapped[float] = mapped_column(Float, nullable=False)
    max_score: Mapped[float] = mapped_column(Float, nullable=False)
    interpretation: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    # JSON: [{"questionId": 1, "value": 2}, ...]
    answers: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    completed_at: Mapped[str] = mapped_column(String(30), nullable=False)

    assessment: Mapped["Assessment"] = relationship("Assessment", back_populates="responses")
    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="assessment_responses"
    )

    __table_args__ = (
        Index("ix_assessment_responses_student_assessment", "student_id", "assessment_id"),
    )


from app.models.user import StudentProfile  # noqa: E402
