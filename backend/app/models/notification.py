"""
Notification model – in-app notifications for all roles.
"""
from __future__ import annotations

import enum
from typing import Optional
from sqlalchemy import String, Integer, Boolean, Enum as SAEnum, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class NotificationCategory(str, enum.Enum):
    APPOINTMENT = "appointment"
    WORKSHOP = "workshop"
    TRAINING = "training"
    SYSTEM = "system"
    REMINDER = "reminder"
    ACTIVITY = "activity"


class Notification(Base, TimestampMixin):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    message: Mapped[str] = mapped_column(String(1000), nullable=False)
    category: Mapped[NotificationCategory] = mapped_column(
        SAEnum(NotificationCategory), nullable=False, index=True
    )
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    action_url: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    related_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    user: Mapped["User"] = relationship(
        "User", back_populates="notifications", foreign_keys=[user_id]
    )

    __table_args__ = (
        Index("ix_notifications_user_read", "user_id", "is_read"),
    )


from app.models.user import User  # noqa: E402
