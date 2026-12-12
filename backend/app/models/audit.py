"""
AuditLog model – records important administrative and system actions.
Never logs sensitive clinical content.
"""
from __future__ import annotations

from typing import Optional
from sqlalchemy import String, Integer, ForeignKey, JSON, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin


class AuditLog(Base, TimestampMixin):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    actor_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    actor_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    actor_role: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    resource_type: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    resource_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    # JSON object with non-sensitive detail (e.g. {"status_changed": "pending→confirmed"})
    detail: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)

    actor: Mapped[Optional["User"]] = relationship(
        "User", back_populates="audit_logs", foreign_keys=[actor_id]
    )

    __table_args__ = (
        Index("ix_audit_logs_action_created", "action", "created_at"),
    )


from app.models.user import User  # noqa: E402
