"""
User, Student, and Counsellor response/request schemas.
Field names match the frontend TypeScript interfaces exactly.
"""
from __future__ import annotations

from typing import Optional, List
from pydantic import BaseModel, EmailStr


# ---------------------------------------------------------------------------
# Base user (safe — no password hash)
# ---------------------------------------------------------------------------
class UserOut(BaseModel):
    id: int
    email: str
    name: str
    role: str
    avatar: Optional[str] = None
    phone: Optional[str] = None
    is_active: bool
    created_at: str

    model_config = {"from_attributes": True}


class StudentOut(UserOut):
    student_id: str           # studentNumber from DB
    department: str
    year: str                 # year_of_study
    wellbeing_score: Optional[float] = None

    model_config = {"from_attributes": True}


class CounsellorOut(UserOut):
    title: str
    bio: Optional[str] = None
    experience: int           # experience_years
    qualifications: List[str] = []
    specialisations: List[str] = []
    languages: List[str] = []
    location: Optional[str] = None
    availability_status: str
    rating: float
    total_sessions: int

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Profile update
# ---------------------------------------------------------------------------
class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    avatar: Optional[str] = None


class UpdateCounsellorProfileRequest(BaseModel):
    bio: Optional[str] = None
    phone: Optional[str] = None
    availability_status: Optional[str] = None


class UpdateNotificationPrefsRequest(BaseModel):
    appointments: Optional[bool] = None
    workshops: Optional[bool] = None
    trainings: Optional[bool] = None
    reminders: Optional[bool] = None
    system: Optional[bool] = None
    email: Optional[bool] = None


class UpdatePrivacyPrefsRequest(BaseModel):
    share_anonymous: Optional[bool] = None
    allow_reminders: Optional[bool] = None
    include_in_reports: Optional[bool] = None


# ---------------------------------------------------------------------------
# Admin user management
# ---------------------------------------------------------------------------
class CreateUserRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str
    student_id: Optional[str] = None
    department: Optional[str] = None
    year: Optional[str] = None
    phone: Optional[str] = None
    title: Optional[str] = None


class UpdateUserStatusRequest(BaseModel):
    is_active: bool


class AdminUserListItem(BaseModel):
    id: int
    email: str
    name: str
    role: str
    is_active: bool
    created_at: str
    department: Optional[str] = None
    year: Optional[str] = None
    student_number: Optional[str] = None
    title: Optional[str] = None
    availability_status: Optional[str] = None

    model_config = {"from_attributes": True}
