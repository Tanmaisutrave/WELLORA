"""
Counselling request, session, and location schemas.
"""
from __future__ import annotations

from typing import Optional
from pydantic import BaseModel


class CounsellingRequestOut(BaseModel):
    id: int
    student_id: int
    counsellor_id: Optional[int]
    request_type: str
    status: str
    reason: Optional[str]
    is_urgent: bool
    created_at: str

    model_config = {"from_attributes": True}


class CreateCounsellingRequestRequest(BaseModel):
    request_type: str           # live | chat | face-to-face
    reason: Optional[str] = None
    is_urgent: bool = False
    counsellor_id: Optional[int] = None


class AssignCounsellingRequestRequest(BaseModel):
    counsellor_id: int


class SessionStatusUpdateRequest(BaseModel):
    status: str                 # in_progress | completed | cancelled | no_show


class CounsellingSessionOut(BaseModel):
    """
    Session details safe for operational display.
    clinical_notes are NEVER included here.
    """
    id: int
    appointment_id: Optional[int]
    counsellor_id: int
    status: str
    session_date: str
    duration_minutes: Optional[int]
    created_at: str

    model_config = {"from_attributes": True}


class CounsellingLocationOut(BaseModel):
    id: int
    name: str
    building: str
    floor: str
    room: str
    phone: str
    email: str
    hours: str
    counsellors: list[str] = []

    model_config = {"from_attributes": True}


class CreateLocationRequest(BaseModel):
    name: str
    building: str
    floor: str
    room: str
    phone: str
    email: str
    hours: str
    counsellor_names: Optional[str] = None
