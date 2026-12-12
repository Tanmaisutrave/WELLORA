"""
Chat conversation and message models.
Access to any conversation is restricted to its participant pair only.
"""
from __future__ import annotations

import enum
from typing import Optional, List
from sqlalchemy import String, Integer, Text, Enum as SAEnum, ForeignKey, Boolean, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class ConversationStatus(str, enum.Enum):
    PENDING = "pending"
    ACTIVE = "active"
    CLOSED = "closed"


class ChatConversation(Base, TimestampMixin):
    __tablename__ = "chat_conversations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("student_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    counsellor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("counsellor_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[ConversationStatus] = mapped_column(
        SAEnum(ConversationStatus), default=ConversationStatus.PENDING, nullable=False, index=True
    )
    last_message: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    last_message_time: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    student_unread_count: Mapped[int] = mapped_column(Integer, default=0)
    counsellor_unread_count: Mapped[int] = mapped_column(Integer, default=0)

    # Relationships
    student: Mapped["StudentProfile"] = relationship(
        "StudentProfile", back_populates="chat_conversations", foreign_keys=[student_id]
    )
    counsellor: Mapped["CounsellorProfile"] = relationship(
        "CounsellorProfile", back_populates="chat_conversations", foreign_keys=[counsellor_id]
    )
    messages: Mapped[List["ChatMessage"]] = relationship(
        "ChatMessage", back_populates="conversation",
        cascade="all, delete-orphan", order_by="ChatMessage.created_at"
    )

    __table_args__ = (
        Index("ix_chat_conversations_student_counsellor", "student_id", "counsellor_id"),
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    conversation_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("chat_conversations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sender_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    sender_role: Mapped[str] = mapped_column(String(20), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[str] = mapped_column(String(30), nullable=False)   # ISO timestamp string

    conversation: Mapped["ChatConversation"] = relationship(
        "ChatConversation", back_populates="messages"
    )

    __table_args__ = (
        Index("ix_chat_messages_conversation_created", "conversation_id", "created_at"),
    )


from app.models.user import StudentProfile, CounsellorProfile  # noqa: E402
