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


def notify_appointment_confirmed(
    db: Session,
    student_user_id: int,
    counsellor_name: str,
    date: str,
    time: str,
    related_id: str | None = None,
) -> None:
    create_notification(
        db, student_user_id,
        title="Appointment Confirmed",
        message=f"Your session with {counsellor_name} on {date} at {time} has been confirmed.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/student/appointments",
        related_id=related_id,
    )


def notify_appointment_cancelled(
    db: Session,
    student_user_id: int,
    counsellor_name: str,
    date: str,
    time: str | None = None,
    related_id: str | None = None,
) -> None:
    when = f"on {date} at {time}" if time else f"on {date}"
    create_notification(
        db, student_user_id,
        title="Appointment Cancelled",
        message=f"Your session with {counsellor_name} {when} has been cancelled.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/student/appointments",
        related_id=related_id,
    )


def notify_appointment_cancelled_by_student(
    db: Session,
    counsellor_user_id: int,
    student_name: str,
    date: str,
    time: str,
    related_id: str | None = None,
) -> None:
    create_notification(
        db, counsellor_user_id,
        title="Appointment Cancelled",
        message=f"{student_name} has cancelled their session on {date} at {time}.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/counsellor/sessions",
        related_id=related_id,
    )


def notify_appointment_rescheduled(
    db: Session,
    counsellor_user_id: int,
    student_name: str,
    date: str,
    time: str,
    related_id: str | None = None,
) -> None:
    create_notification(
        db, counsellor_user_id,
        title="Appointment Rescheduled",
        message=f"{student_name} rescheduled their session to {date} at {time}.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/counsellor/sessions",
        related_id=related_id,
    )


def notify_appointment_completed(
    db: Session,
    student_user_id: int,
    counsellor_name: str,
    date: str,
    time: str,
    related_id: str | None = None,
) -> None:
    create_notification(
        db, student_user_id,
        title="Appointment Completed",
        message=f"Your session with {counsellor_name} on {date} at {time} has been marked as completed.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/student/appointments",
        related_id=related_id,
    )


def notify_new_appointment_request(
    db: Session,
    counsellor_user_id: int,
    student_name: str,
    date: str,
    time: str,
    related_id: str | None = None,
) -> None:
    create_notification(
        db, counsellor_user_id,
        title="New Appointment Request",
        message=f"{student_name} has requested a session on {date} at {time}.",
        category=NotificationCategory.APPOINTMENT,
        action_url="/counsellor/sessions",
        related_id=related_id,
    )


def notify_counselling_request_submitted(
    db: Session,
    recipient_user_id: int,
    student_name: str,
    request_type: str,
    is_urgent: bool = False,
    action_url: str | None = "/counsellor/sessions",
    related_id: str | None = None,
) -> None:
    title = "Urgent Counselling Request" if is_urgent else "New Counselling Request"
    urgency_text = "an urgent" if is_urgent else "a"
    create_notification(
        db, recipient_user_id,
        title=title,
        message=f"{student_name} submitted {urgency_text} {request_type} counselling request.",
        category=NotificationCategory.APPOINTMENT,
        action_url=action_url,
        related_id=related_id,
    )


def notify_counselling_request_assigned(
    db: Session,
    student_user_id: int,
    counsellor_name: str,
    request_type: str,
    action_url: str | None = "/student/live-counselling",
    related_id: str | None = None,
) -> None:
    create_notification(
        db, student_user_id,
        title="Counselling Request Assigned",
        message=f"{counsellor_name} has been assigned to your {request_type} counselling request.",
        category=NotificationCategory.APPOINTMENT,
        action_url=action_url,
        related_id=related_id,
    )


def notify_counselling_request_cancelled(
    db: Session,
    recipient_user_id: int,
    actor_name: str,
    request_type: str,
    cancelled_by_student: bool,
    action_url: str | None = None,
    related_id: str | None = None,
) -> None:
    if cancelled_by_student:
        msg = f"{actor_name} cancelled their {request_type} counselling request."
    else:
        msg = f"Your {request_type} counselling request was cancelled by {actor_name}."
    create_notification(
        db, recipient_user_id,
        title="Counselling Request Cancelled",
        message=msg,
        category=NotificationCategory.APPOINTMENT,
        action_url=action_url,
        related_id=related_id,
    )


def notify_counselling_session_status_changed(
    db: Session,
    student_user_id: int,
    counsellor_name: str,
    session_date: str,
    status_value: str,
    related_id: str | None = None,
) -> None:
    status_messages = {
        "scheduled": ("Counselling Session Scheduled", f"Your counselling session with {counsellor_name} is scheduled for {session_date}."),
        "in_progress": ("Counselling Session Started", f"Your counselling session with {counsellor_name} on {session_date} is now in progress."),
        "completed": ("Counselling Session Completed", f"Your counselling session with {counsellor_name} on {session_date} has been completed."),
        "cancelled": ("Counselling Session Cancelled", f"Your counselling session with {counsellor_name} on {session_date} has been cancelled."),
        "no_show": ("Missed Counselling Session", f"Your counselling session with {counsellor_name} on {session_date} was marked as no-show."),
    }
    title, msg = status_messages.get(
        status_value,
        ("Counselling Session Updated", f"Your counselling session with {counsellor_name} on {session_date} status changed to {status_value}."),
    )
    create_notification(
        db, student_user_id,
        title=title,
        message=msg,
        category=NotificationCategory.APPOINTMENT,
        action_url="/student/appointments",
        related_id=related_id,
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
