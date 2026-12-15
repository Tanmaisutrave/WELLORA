"""
Notification endpoints – list, mark read, create (admin), delete.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, update
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_admin
from app.models.user import User
from app.models.notification import Notification
from app.schemas.notification import CreateNotificationRequest
from app.utils.helpers import now_iso

router = APIRouter(prefix="/notifications", tags=["Notifications"])


def _fmt(n: Notification) -> dict:
    return {
        "id": n.id,
        "user_id": n.user_id,
        "title": n.title,
        "message": n.message,
        "category": n.category.value,
        "is_read": n.is_read,
        "created_at": str(n.created_at) if n.created_at else "",
        "action_url": n.action_url,
        "related_id": n.related_id,
    }


def _count_unread(db: Session, user_id: int) -> int:
    """Return total unread notification count for a user."""
    return db.execute(
        select(func.count())
        .select_from(Notification)
        .where(Notification.user_id == user_id, Notification.is_read == False)
    ).scalar_one()


@router.get("/")
def list_notifications(
    unread_only: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = select(Notification).where(Notification.user_id == current_user.id)
    if unread_only:
        q = q.where(Notification.is_read == False)
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = (
        db.execute(
            q.order_by(Notification.created_at.desc(), Notification.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        .scalars()
        .all()
    )
    unread = _count_unread(db, current_user.id)
    return {"items": [_fmt(n) for n in items], "total": total, "unread": unread}


@router.get("/unread-count")
def get_unread_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {"unread": _count_unread(db, current_user.id)}


@router.patch("/mark-all-read")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read == False)
        .values(is_read=True, updated_at=now_iso())
    )
    db.commit()
    return {"message": "All notifications marked as read."}


@router.patch("/{notif_id}/read")
def mark_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = db.get(Notification, notif_id)
    if not n or n.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    n.updated_at = now_iso()
    db.commit()
    return {"message": "Marked as read."}


@router.post("/", dependencies=[Depends(require_admin)], status_code=status.HTTP_201_CREATED)
def create_notification(
    payload: CreateNotificationRequest,
    db: Session = Depends(get_db),
):
    target_user = db.get(User, payload.user_id)
    if not target_user:
        raise HTTPException(status_code=404, detail="Target user not found.")

    ts = now_iso()
    n = Notification(
        user_id=payload.user_id,
        title=payload.title,
        message=payload.message,
        category=payload.category,
        is_read=False,
        action_url=payload.action_url,
        related_id=payload.related_id,
        created_at=ts,
        updated_at=ts,
    )
    db.add(n)
    db.commit()
    db.refresh(n)
    return _fmt(n)


@router.delete("/{notif_id}")
def delete_notification(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = db.get(Notification, notif_id)
    if not n or n.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Notification not found.")
    db.delete(n)
    db.commit()
    return {"message": "Notification deleted."}
