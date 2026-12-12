"""
Notification schemas.
"""
from __future__ import annotations

from typing import Optional
from pydantic import BaseModel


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
    category: str
    action_url: Optional[str] = None
    related_id: Optional[str] = None
