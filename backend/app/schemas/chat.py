"""
Chat conversation and message schemas.
"""
from __future__ import annotations

from typing import Optional, List
from pydantic import BaseModel


class ChatMessageOut(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    sender_name: str
    sender_role: str
    content: str
    timestamp: str              # created_at ISO string
    is_read: bool

    model_config = {"from_attributes": True}


class ChatConversationOut(BaseModel):
    id: int
    student_id: int
    counsellor_id: int
    student_name: str
    counsellor_name: str
    status: str
    last_message: Optional[str] = None
    last_message_time: Optional[str] = None
    unread_count: int           # depends on viewer role
    created_at: str

    model_config = {"from_attributes": True}


class ChatConversationDetailOut(ChatConversationOut):
    messages: List[ChatMessageOut] = []


class SendMessageRequest(BaseModel):
    content: str


class StartConversationRequest(BaseModel):
    counsellor_id: int


class UpdateConversationStatusRequest(BaseModel):
    status: str                 # active | closed | pending
