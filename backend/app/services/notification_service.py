"""
Notification service – creates in-app notifications.
Email delivery is behind a feature flag (EMAIL_ENABLED in .env).
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.notification import Notification, NotificationCategory
from app.utils.helpers import now_iso


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    category: NotificationCategory,
    action_url: str | None = None,
    related_id: str | None = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        category=category,
        is_read=False,
        action_url=action_url,
        related_id=related_id,
        created_at=now_iso(),
        updated_at=now_iso(),
    )
    db.add(notif)
    return notif


def notify_appointment_confirmed(db: Session, student_user_id: int, counsellor_name: str, date: str, time: str) -> None:
    create_notification(
        db, student_user_id,
        title="Appointment Confirmed",
        message=f"Your session with {counsellor_name} on {date} at {time} has been confirmed.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/student/appointments",
    )


def notify_appointment_cancelled(db: Session, student_user_id: int, counsellor_name: str, date: str) -> None:
    create_notification(
        db, student_user_id,
        title="Appointment Cancelled",
        message=f"Your session with {counsellor_name} on {date} has been cancelled.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/student/appointments",
    )


def notify_new_appointment_request(db: Session, counsellor_user_id: int, student_name: str, date: str, time: str) -> None:
    create_notification(
        db, counsellor_user_id,
        title="New Appointment Request",
        message=f"{student_name} has requested a session on {date} at {time}.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/counsellor/sessions",
    )


def notify_workshop_registration(db: Session, student_user_id: int, workshop_title: str) -> None:
    create_notification(
        db, student_user_id,
        title="Workshop Registration Confirmed",
        message=f"You are registered for \"{workshop_title}\".",
        category=NotificationCategory.WORKSHOP,
        action_url="/student/workshops",
    )


def notify_training_enrollment(db: Session, student_user_id: int, training_title: str) -> None:
    create_notification(
        db, student_user_id,
        title="Training Enrollment Confirmed",
        message=f"You have enrolled in \"{training_title}\".",
        category=NotificationCategory.TRAINING,
        action_url="/student/trainings",
    )
