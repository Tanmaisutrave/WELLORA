"""
Workshop schemas – matching frontend Workshop interface.
"""
from __future__ import annotations

from typing import Optional, List
from pydantic import BaseModel


class WorkshopOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    facilitator: str
    category: str
    date: str               # workshop_date
    time: str               # workshop_time
    duration: int           # duration_minutes → 'duration'
    location: str
    mode: str
    capacity: int
    registered: int         # registered_count → 'registered'
    status: str
    tags: List[str] = []
    image_url: Optional[str] = None
    # Student-specific field injected by service layer
    registration_status: Optional[str] = None

    model_config = {"from_attributes": True}


class CreateWorkshopRequest(BaseModel):
    title: str
    description: Optional[str] = None
    facilitator: str
    category: str
    date: str
    time: str
    duration_minutes: int
    location: str
    mode: str
    capacity: int
    tags: Optional[List[str]] = None
    image_url: Optional[str] = None


class UpdateWorkshopRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    facilitator: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = None
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    mode: Optional[str] = None
    capacity: Optional[int] = None
    status: Optional[str] = None
    tags: Optional[List[str]] = None


class WorkshopRegistrationOut(BaseModel):
    id: int
    workshop_id: int
    student_id: int
    status: str
    registered_at: str

    model_config = {"from_attributes": True}
