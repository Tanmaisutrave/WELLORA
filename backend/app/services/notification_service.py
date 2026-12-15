"""
Notification service – creates preference-aware in-app notifications.
Email delivery is not currently implemented in this codebase (SMTP_* / EMAIL_ENABLED
remain unconfigured placeholders in config.py).
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.notification import Notification, NotificationCategory
from app.models.user import User
from app.utils.helpers import now_iso

# Maps NotificationCategory to the corresponding User.notif_* boolean column.
# Categories without a dedicated column (e.g. ACTIVITY) default to enabled (True).
_CATEGORY_PREF_FIELD: dict[NotificationCategory, str] = {
    NotificationCategory.APPOINTMENT: "notif_appointments",
    NotificationCategory.WORKSHOP: "notif_workshops",
    NotificationCategory.TRAINING: "notif_trainings",
    NotificationCategory.REMINDER: "notif_reminders",
    NotificationCategory.SYSTEM: "notif_system",
}


def is_in_app_notification_enabled(user: User, category: NotificationCategory) -> bool:
    """
    Return True if in-app notifications for `category` are enabled for `user`.
    Default policy: missing or None preference values default to enabled (True).
    """
    pref_field = _CATEGORY_PREF_FIELD.get(category)
    if not pref_field:
        return True
    pref_value = getattr(user, pref_field, None)
    if pref_value is None:
        return True
    return bool(pref_value)


def _notification_already_exists(
    db: Session,
    user_id: int,
    category: NotificationCategory,
    related_id: str,
) -> bool:
    """Check both pending session objects and persisted rows to prevent duplicates."""
    for pending in db.new:
        if (
            isinstance(pending, Notification)
            and pending.user_id == user_id
            and pending.category == category
            and pending.related_id == related_id
        ):
            return True

    existing_id = db.execute(
        select(Notification.id)
        .where(
            Notification.user_id == user_id,
            Notification.category == category,
            Notification.related_id == related_id,
        )
        .limit(1)
    ).scalar_one_or_none()
    return existing_id is not None


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    category: NotificationCategory | str,
    action_url: str | None = None,
    related_id: str | None = None,
    *,
    respect_preferences: bool = True,
    deduplicate: bool = False,
) -> Notification | None:
    """
    Stage an in-app Notification on `db` without committing the transaction.
    Returns None if the recipient is missing/inactive, opted out via preferences,
    or a matching deduplicated notification already exists.
    """
    cat = category if isinstance(category, NotificationCategory) else NotificationCategory(category)

    user = db.get(User, user_id)
    if not user or not user.is_active:
        return None

    if respect_preferences and not is_in_app_notification_enabled(user, cat):
        return None

    if deduplicate and related_id and _notification_already_exists(db, user_id, cat, related_id):
        return None

    ts = now_iso()
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        category=cat,
        is_read=False,
        action_url=action_url,
        related_id=related_id,
        created_at=ts,
        updated_at=ts,
    )
    db.add(notif)
    return notif


# ---------------------------------------------------------------------------
# Appointment & Counselling notifications
# ---------------------------------------------------------------------------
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


# ---------------------------------------------------------------------------
# Workshop notifications
# ---------------------------------------------------------------------------
def notify_workshop_registration(
    db: Session,
    student_user_id: int,
    workshop_title: str,
    workshop_id: int | None = None,
    related_id: str | None = None,
) -> None:
    rel = related_id or (f"workshop-reg:{workshop_id}" if workshop_id is not None else None)
    create_notification(
        db, student_user_id,
        title="Workshop Registration Confirmed",
        message=f"You are registered for \"{workshop_title}\".",
        category=NotificationCategory.WORKSHOP,
        action_url="/student/workshops",
        related_id=rel,
    )


def notify_workshop_waitlisted(
    db: Session,
    student_user_id: int,
    workshop_title: str,
    workshop_id: int | None = None,
    related_id: str | None = None,
) -> None:
    rel = related_id or (f"workshop-waitlist:{workshop_id}" if workshop_id is not None else None)
    create_notification(
        db, student_user_id,
        title="Added to Workshop Waitlist",
        message=f"\"{workshop_title}\" is currently full. You have been added to the waitlist.",
        category=NotificationCategory.WORKSHOP,
        action_url="/student/workshops",
        related_id=rel,
    )


def notify_workshop_waitlist_promoted(
    db: Session,
    student_user_id: int,
    workshop_title: str,
    workshop_id: int | None = None,
    related_id: str | None = None,
) -> None:
    rel = related_id or (f"workshop-promoted:{workshop_id}" if workshop_id is not None else None)
    create_notification(
        db, student_user_id,
        title="Workshop Seat Available – Confirmed",
        message=f"A seat opened up and your registration for \"{workshop_title}\" is now confirmed.",
        category=NotificationCategory.WORKSHOP,
        action_url="/student/workshops",
        related_id=rel,
    )


def notify_workshop_updated(
    db: Session,
    student_user_id: int,
    workshop_title: str,
    changed_fields: list[str] | None = None,
    workshop_id: int | None = None,
) -> None:
    details = f" ({', '.join(changed_fields)})" if changed_fields else ""
    create_notification(
        db, student_user_id,
        title="Workshop Details Updated",
        message=f"Details for \"{workshop_title}\" have been updated{details}. Please review the latest schedule.",
        category=NotificationCategory.WORKSHOP,
        action_url="/student/workshops",
        related_id=(f"workshop-update:{workshop_id}" if workshop_id is not None else None),
    )


def notify_workshop_cancelled(
    db: Session,
    student_user_id: int,
    workshop_title: str,
    workshop_date: str | None = None,
    workshop_id: int | None = None,
) -> None:
    when = f" scheduled for {workshop_date}" if workshop_date else ""
    create_notification(
        db, student_user_id,
        title="Workshop Cancelled",
        message=f"The workshop \"{workshop_title}\"{when} has been cancelled.",
        category=NotificationCategory.WORKSHOP,
        action_url="/student/workshops",
        related_id=(f"workshop-cancel:{workshop_id}" if workshop_id is not None else None),
        deduplicate=(workshop_id is not None),
    )


# ---------------------------------------------------------------------------
# Training notifications
# ---------------------------------------------------------------------------
def notify_training_enrollment(
    db: Session,
    student_user_id: int,
    training_title: str,
    training_id: int | None = None,
) -> None:
    rel = f"training-enrol:{training_id}" if training_id is not None else None
    create_notification(
        db, student_user_id,
        title="Training Enrollment Confirmed",
        message=f"You have enrolled in \"{training_title}\".",
        category=NotificationCategory.TRAINING,
        action_url="/student/trainings",
        related_id=rel,
        deduplicate=(rel is not None),
    )


def notify_training_module_completed(
    db: Session,
    student_user_id: int,
    training_title: str,
    completed_modules: int,
    total_modules: int,
    training_id: int | None = None,
) -> None:
    rel = (
        f"training:{training_id}:module:{completed_modules}"
        if training_id is not None
        else None
    )
    create_notification(
        db, student_user_id,
        title="Training Module Completed",
        message=f"You completed module {completed_modules} of {total_modules} in \"{training_title}\".",
        category=NotificationCategory.TRAINING,
        action_url="/student/trainings",
        related_id=rel,
        deduplicate=(rel is not None),
    )


def notify_training_completed(
    db: Session,
    student_user_id: int,
    training_title: str,
    training_id: int | None = None,
) -> None:
    rel = f"training-complete:{training_id}" if training_id is not None else None
    create_notification(
        db, student_user_id,
        title="Training Completed",
        message=f"Congratulations! You have completed \"{training_title}\".",
        category=NotificationCategory.TRAINING,
        action_url="/student/trainings",
        related_id=rel,
        deduplicate=(rel is not None),
    )


def notify_training_certificate_available(
    db: Session,
    student_user_id: int,
    training_title: str,
    certificate_number: str,
    training_id: int | None = None,
) -> None:
    rel = f"training-cert:{training_id}" if training_id is not None else None
    create_notification(
        db, student_user_id,
        title="Training Certificate Available",
        message=f"Your certificate ({certificate_number}) for \"{training_title}\" is now ready.",
        category=NotificationCategory.TRAINING,
        action_url="/student/trainings",
        related_id=rel,
        deduplicate=(rel is not None),
    )


# ---------------------------------------------------------------------------
# Achievement notifications
# ---------------------------------------------------------------------------
def notify_achievement_unlocked(
    db: Session,
    student_user_id: int,
    achievement_title: str,
    achievement_description: str | None = None,
    achievement_id: int | None = None,
) -> None:
    rel = f"achievement:{achievement_id}" if achievement_id is not None else None
    suffix = f" – {achievement_description}" if achievement_description else ""
    create_notification(
        db, student_user_id,
        title=f"Achievement Unlocked: {achievement_title}",
        message=f"You earned the \"{achievement_title}\" achievement{suffix}.",
        category=NotificationCategory.ACTIVITY,
        action_url="/student/activities",
        related_id=rel,
        deduplicate=(rel is not None),
    )
