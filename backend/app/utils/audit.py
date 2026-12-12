"""
Audit logging helper.
"""
from __future__ import annotations

from typing import Optional
from sqlalchemy.orm import Session

from app.models.audit import AuditLog
from app.utils.helpers import now_iso


def log_action(
    db: Session,
    action: str,
    actor_id: Optional[int] = None,
    actor_email: Optional[str] = None,
    actor_role: Optional[str] = None,
    resource_type: Optional[str] = None,
    resource_id: Optional[str] = None,
    detail: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
) -> None:
    """Write an audit log entry. Never include clinical or sensitive data in detail."""
    entry = AuditLog(
        actor_id=actor_id,
        actor_email=actor_email,
        actor_role=actor_role,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id) if resource_id else None,
        detail=detail,
        ip_address=ip_address,
        user_agent=user_agent,
        created_at=now_iso(),
        updated_at=now_iso(),
    )
    db.add(entry)
    # Caller is responsible for db.commit()
