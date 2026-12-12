"""
Appointment schemas – matching frontend Appointment interface exactly.
"""
from __future__ import annotations

from typing import Optional
from pydantic import BaseModel


class AppointmentOut(BaseModel):
    id: int
    student_id: int
    counsellor_id: Optional[int]
    counsellor_name: str
    student_name: str
    type: str                   # appointment_type mapped to frontend 'type'
    status: str
    date: str                   # appointment_date
    time: str                   # appointment_time
    duration: int               # duration_minutes → frontend 'duration'
    location: Optional[str] = None
    notes: Optional[str] = None  # student_notes
    created_at: str

    model_config = {"from_attributes": True}


class BookAppointmentRequest(BaseModel):
    counsellor_id: int
    appointment_type: str       # face-to-face | chat | live
    date: str                   # YYYY-MM-DD
    time: str                   # HH:MM
    notes: Optional[str] = None
    timezone: Optional[str] = None


class RescheduleAppointmentRequest(BaseModel):
    date: str
    time: str
    notes: Optional[str] = None
    timezone: Optional[str] = None


class AppointmentStatusUpdateRequest(BaseModel):
    status: str                 # confirmed | cancelled | completed | rescheduled
    counsellor_notes: Optional[str] = None
