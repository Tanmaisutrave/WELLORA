"""
Resource and SelfHelpActivity models.
"""
from __future__ import annotations

import enum
from typing import Optional
from sqlalchemy import String, Integer, Text, Enum as SAEnum, Boolean, JSON, Index
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin


class ResourceCategory(str, enum.Enum):
    ANXIETY = "anxiety"
    DEPRESSION = "depression"
    STRESS = "stress"
    RELATIONSHIPS = "relationships"
    SLEEP = "sleep"
    MINDFULNESS = "mindfulness"
    SELF_CARE = "self-care"
    CRISIS = "crisis"
    ACADEMIC = "academic"


class ResourceType(str, enum.Enum):
    ARTICLE = "article"
    VIDEO = "video"
    GUIDE = "guide"
    WORKSHEET = "worksheet"
    PODCAST = "podcast"


class SelfHelpCategory(str, enum.Enum):
    MEDITATION = "meditation"
    BREATHING = "breathing"
    JOURNALING = "journaling"
    EXERCISE = "exercise"
    SLEEP = "sleep"
    NUTRITION = "nutrition"
    SOCIAL = "social"


class DifficultyLevel(str, enum.Enum):
    EASY = "easy"
    MEDIUM = "medium"
    CHALLENGING = "challenging"


class Resource(Base, TimestampMixin):
    __tablename__ = "resources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[ResourceCategory] = mapped_column(SAEnum(ResourceCategory), nullable=False, index=True)
    resource_type: Mapped[ResourceType] = mapped_column(SAEnum(ResourceType), nullable=False, index=True)
    author: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    read_time_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    url: Mapped[Optional[str]] = mapped_column(String(1000), nullable=True)
    tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)   # list of strings
    published_at: Mapped[str] = mapped_column(String(10), nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    __table_args__ = (
        Index("ix_resources_category_type", "category", "resource_type"),
    )


class SelfHelpActivity(Base, TimestampMixin):
    __tablename__ = "self_help_activities"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[SelfHelpCategory] = mapped_column(
        SAEnum(SelfHelpCategory), nullable=False, index=True
    )
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    difficulty: Mapped[DifficultyLevel] = mapped_column(SAEnum(DifficultyLevel), nullable=False)
    instructions: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)   # list of strings
    benefits: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)       # list of strings
    tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)           # list of strings
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
