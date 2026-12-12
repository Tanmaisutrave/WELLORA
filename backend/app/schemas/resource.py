"""
Resource and SelfHelpActivity schemas.
"""
from __future__ import annotations

from typing import Optional, List
from pydantic import BaseModel


class ResourceOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: str
    type: str                   # resource_type → 'type'
    author: Optional[str] = None
    read_time: Optional[int] = None   # read_time_minutes → 'readTime'
    url: Optional[str] = None
    tags: List[str] = []
    published_at: str
    is_featured: bool

    model_config = {"from_attributes": True}


class SelfHelpActivityOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: str
    duration: int               # duration_minutes → 'duration'
    difficulty: str
    instructions: List[str] = []
    benefits: List[str] = []
    tags: List[str] = []

    model_config = {"from_attributes": True}


class CreateResourceRequest(BaseModel):
    title: str
    description: Optional[str] = None
    category: str
    resource_type: str
    author: Optional[str] = None
    read_time_minutes: Optional[int] = None
    url: Optional[str] = None
    tags: Optional[List[str]] = None
    published_at: str
    is_featured: bool = False
