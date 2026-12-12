"""
Student profile and dashboard endpoints.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_student, require_admin
from app.models.user import User
from app.models.appointment import Appointment, AppointmentStatus
from app.models.activity import StudentActivity, ActivityStatus
from app.models.notification import Notification
from app.schemas.user import UpdateProfileRequest, UpdateNotificationPrefsRequest, UpdatePrivacyPrefsRequest
from app.utils.helpers import now_iso

router = APIRouter(prefix="/students", tags=["Students"])


@router.get("/dashboard")
def student_dashboard(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Summary data for the student dashboard."""
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    # Upcoming appointments
    upcoming = db.execute(
        select(Appointment)
        .where(
            Appointment.student_id == sp.id,
            Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
        )
        .order_by(Appointment.appointment_date, Appointment.appointment_time)
        .limit(5)
    ).scalars().all()

    # Activity counts
    total_activities = db.execute(
        select(func.count()).where(StudentActivity.student_id == sp.id)
    ).scalar_one()
    completed_activities = db.execute(
        select(func.count()).where(
            StudentActivity.student_id == sp.id,
            StudentActivity.status == ActivityStatus.COMPLETED,
        )
    ).scalar_one()

    # Unread notifications
    unread_notifications = db.execute(
        select(func.count()).where(
            Notification.user_id == current_user.id,
            Notification.is_read == False,
        )
    ).scalar_one()

    return {
        "student": {
            "id": sp.id,
            "name": current_user.name,
            "student_id": sp.student_number,
            "department": sp.department,
            "year": sp.year_of_study,
            "wellbeing_score": sp.wellbeing_score,
        },
        "stats": {
            "total_activities": total_activities,
            "completed_activities": completed_activities,
            "upcoming_appointments": len(upcoming),
            "unread_notifications": unread_notifications,
        },
        "upcoming_appointments": [_fmt_apt(a, db) for a in upcoming],
    }


@router.get("/profile")
def get_profile(current_user: User = Depends(require_student)):
    sp = current_user.student_profile
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "phone": current_user.phone,
        "avatar": current_user.avatar,
        "student_id": sp.student_number if sp else None,
        "department": sp.department if sp else None,
        "year": sp.year_of_study if sp else None,
        "wellbeing_score": sp.wellbeing_score if sp else None,
        "is_active": current_user.is_active,
        "created_at": str(current_user.created_at),
        "notification_prefs": {
            "appointments": current_user.notif_appointments,
            "workshops": current_user.notif_workshops,
            "trainings": current_user.notif_trainings,
            "reminders": current_user.notif_reminders,
            "system": current_user.notif_system,
            "email": current_user.notif_email,
        },
        "privacy_prefs": {
            "share_anonymous": current_user.privacy_share_anonymous,
            "allow_reminders": current_user.privacy_allow_reminders,
            "include_in_reports": current_user.privacy_include_in_reports,
        },
    }


@router.patch("/profile")
def update_profile(
    payload: UpdateProfileRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    if payload.name is not None:
        current_user.name = payload.name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone
    if payload.avatar is not None:
        current_user.avatar = payload.avatar
    current_user.updated_at = now_iso()
    db.commit()
    return {"message": "Profile updated."}


@router.patch("/notification-preferences")
def update_notification_prefs(
    payload: UpdateNotificationPrefsRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    if payload.appointments is not None:
        current_user.notif_appointments = payload.appointments
    if payload.workshops is not None:
        current_user.notif_workshops = payload.workshops
    if payload.trainings is not None:
        current_user.notif_trainings = payload.trainings
    if payload.reminders is not None:
        current_user.notif_reminders = payload.reminders
    if payload.system is not None:
        current_user.notif_system = payload.system
    if payload.email is not None:
        current_user.notif_email = payload.email
    db.commit()
    return {"message": "Notification preferences updated."}


@router.patch("/privacy-preferences")
def update_privacy_prefs(
    payload: UpdatePrivacyPrefsRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    if payload.share_anonymous is not None:
        current_user.privacy_share_anonymous = payload.share_anonymous
    if payload.allow_reminders is not None:
        current_user.privacy_allow_reminders = payload.allow_reminders
    if payload.include_in_reports is not None:
        current_user.privacy_include_in_reports = payload.include_in_reports
    db.commit()
    return {"message": "Privacy preferences updated."}


# ---------------------------------------------------------------------------
# Admin: list all students
# ---------------------------------------------------------------------------
@router.get("/", dependencies=[Depends(require_admin)])
def list_students(
    page: int = 1,
    page_size: int = 20,
    search: str = "",
    department: str = "",
    is_active: str = "",
    db: Session = Depends(get_db),
):
    q = select(User).where(User.role == "student")
    if search:
        q = q.where(User.name.ilike(f"%{search}%") | User.email.ilike(f"%{search}%"))
    if is_active in ("true", "false"):
        q = q.where(User.is_active == (is_active == "true"))

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    users = db.execute(q.offset((page - 1) * page_size).limit(page_size)).scalars().all()

    items = []
    for u in users:
        sp = u.student_profile
        items.append({
            "id": u.id,
            "email": u.email,
            "name": u.name,
            "role": u.role.value,
            "is_active": u.is_active,
            "created_at": str(u.created_at),
            "student_number": sp.student_number if sp else None,
            "department": sp.department if sp else None,
            "year": sp.year_of_study if sp else None,
            "wellbeing_score": sp.wellbeing_score if sp else None,
        })

    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/{student_id}", dependencies=[Depends(require_admin)])
def get_student_detail(student_id: int, db: Session = Depends(get_db)):
    user = db.get(User, student_id)
    if not user or user.role.value != "student":
        raise HTTPException(status_code=404, detail="Student not found.")
    sp = user.student_profile
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "phone": user.phone,
        "is_active": user.is_active,
        "created_at": str(user.created_at),
        "student_number": sp.student_number if sp else None,
        "department": sp.department if sp else None,
        "year": sp.year_of_study if sp else None,
        "wellbeing_score": sp.wellbeing_score if sp else None,
    }


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _fmt_apt(apt: Appointment, db: Session) -> dict:
    counsellor_name = ""
    if apt.counsellor_id:
        cp = apt.counsellor
        if cp and cp.user:
            counsellor_name = cp.user.name
    return {
        "id": apt.id,
        "type": apt.appointment_type.value,
        "status": apt.status.value,
        "date": apt.appointment_date,
        "time": apt.appointment_time,
        "duration": apt.duration_minutes,
        "location": apt.location,
        "counsellor_name": counsellor_name,
    }
