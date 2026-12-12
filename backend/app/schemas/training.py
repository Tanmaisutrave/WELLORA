"""
Training schemas – matching frontend Training / StudentTrainingProgress interfaces.
"""
from __future__ import annotations

from typing import Optional, List
from pydantic import BaseModel


class TrainingOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: str
    instructor: str
    duration: int           # duration_hours → 'duration'
    modules: int            # module_count → 'modules'
    level: str
    enrolled_count: int
    capacity: int
    start_date: str
    end_date: str
    status: str
    tags: List[str] = []
    image_url: Optional[str] = None

    model_config = {"from_attributes": True}


class StudentTrainingProgressOut(BaseModel):
    training_id: int
    student_id: int
    enrolled_date: str
    completed_modules: int
    total_modules: int
    status: str
    completed_date: Optional[str] = None
    certificate_id: Optional[str] = None   # certificate number string

    model_config = {"from_attributes": True}


class CreateTrainingRequest(BaseModel):
    title: str
    description: Optional[str] = None
    category: str
    instructor: str
    duration_hours: int
    module_count: int
    level: str
    capacity: int
    start_date: str
    end_date: str
    tags: Optional[List[str]] = None
    image_url: Optional[str] = None


class UpdateTrainingRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    instructor: Optional[str] = None
    capacity: Optional[int] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: Optional[str] = None
    tags: Optional[List[str]] = None


class UpdateProgressRequest(BaseModel):
    completed_modules: int
