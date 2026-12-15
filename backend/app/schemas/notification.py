"""
Notification schemas.
"""
from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, field_validator

from app.models.notification import NotificationCategory


class NotificationOut(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    category: str
    is_read: bool
    created_at: str
    action_url: Optional[str] = None
    related_id: Optional[str] = None

    model_config = {"from_attributes": True}


class CreateNotificationRequest(BaseModel):
    user_id: int
    title: str
    message: str
    category: NotificationCategory
    action_url: Optional[str] = None
    related_id: Optional[str] = None

    @field_validator("category", mode="before")
    @classmethod
    def validate_category(cls, value: object) -> NotificationCategory:
        if isinstance(value, NotificationCategory):
            return value
        if isinstance(value, str):
            normalized = value.strip().lower()
            try:
                return NotificationCategory(normalized)
            except ValueError:
                pass
        valid_categories = ", ".join(c.value for c in NotificationCategory)
        raise ValueError(f"Invalid notification category. Must be one of: {valid_categories}.")
