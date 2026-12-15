"""
Appointment booking, cancellation, rescheduling, and management.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_student, require_counsellor_or_admin
from app.models.user import User, UserRole, CounsellorProfile
from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
from app.models.activity import StudentActivity, ActivityType, ActivityStatus
from app.schemas.appointment import (
    BookAppointmentRequest, RescheduleAppointmentRequest, AppointmentStatusUpdateRequest
)
from app.services.availability_service import (
    counsellor_booking_guard,
    validate_and_resolve_booking,
)
from app.services.notification_service import (
    notify_appointment_cancelled,
    notify_appointment_cancelled_by_student,
    notify_appointment_completed,
    notify_appointment_confirmed,
    notify_appointment_rescheduled,
    notify_new_appointment_request,
)
from app.api.v1.endpoints.activities import evaluate_achievements
from app.utils.helpers import now_iso
from app.utils.audit import log_action

router = APIRouter(prefix="/appointments", tags=["Appointments"])


def _serialize(apt: Appointment) -> dict:
    student_name = ""
    counsellor_name = ""
    if apt.student and apt.student.user:
        student_name = apt.student.user.name
    if apt.counsellor and apt.counsellor.user:
        counsellor_name = apt.counsellor.user.name
    return {
        "id": apt.id,
        "student_id": apt.student_id,
        "counsellor_id": apt.counsellor_id,
        "counsellor_name": counsellor_name,
        "student_name": student_name,
        "type": apt.appointment_type.value,
        "status": apt.status.value,
        "date": apt.appointment_date,
        "time": apt.appointment_time,
        "duration": apt.duration_minutes,
        "location": apt.location,
        "notes": apt.student_notes,
        "created_at": str(apt.created_at),
    }


# ---------------------------------------------------------------------------
# Student: list own appointments
# ---------------------------------------------------------------------------
@router.get("/")
def list_appointments(
    status_filter: str = "",
    apt_type: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.STUDENT:
        sp = current_user.student_profile
        if not sp:
            return {"items": [], "total": 0}
        q = select(Appointment).where(Appointment.student_id == sp.id)
    elif current_user.role == UserRole.COUNSELLOR:
        cp = current_user.counsellor_profile
        if not cp:
            return {"items": [], "total": 0}
        q = select(Appointment).where(Appointment.counsellor_id == cp.id)
    else:
        # Admin sees all
        q = select(Appointment)

    if status_filter:
        q = q.where(Appointment.status == status_filter)
    if apt_type:
        q = q.where(Appointment.appointment_type == apt_type)

    q = q.order_by(Appointment.appointment_date.desc(), Appointment.appointment_time.desc())
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    apts = db.execute(q.offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {"items": [_serialize(a) for a in apts], "total": total, "page": page, "page_size": page_size}


# ---------------------------------------------------------------------------
# Student: book appointment
# ---------------------------------------------------------------------------
@router.post("/", status_code=status.HTTP_201_CREATED)
def book_appointment(
    payload: BookAppointmentRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    # Validate counsellor exists & is active
    cp = db.get(CounsellorProfile, payload.counsellor_id)
    if not cp or not cp.user or not cp.user.is_active:
        raise HTTPException(status_code=404, detail="Counsellor not found.")

    # Map type
    try:
        apt_type = AppointmentType(payload.appointment_type)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid appointment type: {payload.appointment_type}")

    with counsellor_booking_guard(db, cp.id):
        canon_date, canon_time, duration = validate_and_resolve_booking(
            db,
            cp=cp,
            student_id=sp.id,
            apt_type=apt_type,
            date_str=payload.date,
            time_str=payload.time,
            request_timezone=payload.timezone,
        )

        apt = Appointment(
            student_id=sp.id,
            counsellor_id=cp.id,
            appointment_type=apt_type,
            status=AppointmentStatus.PENDING,
            appointment_date=canon_date,
            appointment_time=canon_time,
            duration_minutes=duration,
            location=cp.office_location if apt_type == AppointmentType.FACE_TO_FACE else None,
            student_notes=payload.notes,
            created_at=now_iso(),
            updated_at=now_iso(),
        )
        db.add(apt)
        db.flush()

        # Create activity record
        _create_activity(db, sp.id, apt)

        # Notify counsellor
        if cp.user:
            notify_new_appointment_request(
                db, cp.user.id, current_user.name, canon_date, canon_time, related_id=str(apt.id)
            )

        db.commit()
        db.refresh(apt)
    return _serialize(apt)


# ---------------------------------------------------------------------------
# Single appointment
# ---------------------------------------------------------------------------
@router.get("/{apt_id}")
def get_appointment(
    apt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    apt = _get_apt_or_404(apt_id, db)
    _check_access(apt, current_user)
    return _serialize(apt)


@router.patch("/{apt_id}/reschedule")
def reschedule(
    apt_id: int,
    payload: RescheduleAppointmentRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    apt = _get_apt_or_404(apt_id, db)
    sp = current_user.student_profile
    if apt.student_id != sp.id:
        raise HTTPException(status_code=403, detail="Not your appointment.")
    if apt.status not in (AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED, AppointmentStatus.RESCHEDULED):
        raise HTTPException(status_code=400, detail="Cannot reschedule this appointment.")

    cp = db.get(CounsellorProfile, apt.counsellor_id) if apt.counsellor_id else None
    if not cp:
        raise HTTPException(status_code=404, detail="Assigned counsellor not found.")

    with counsellor_booking_guard(db, cp.id):
        canon_date, canon_time, _ = validate_and_resolve_booking(
            db,
            cp=cp,
            student_id=sp.id,
            apt_type=apt.appointment_type,
            date_str=payload.date,
            time_str=payload.time,
            request_timezone=payload.timezone,
            exclude_appointment_id=apt.id,
        )

        old_date = apt.appointment_date
        old_time = apt.appointment_time
        apt.appointment_date = canon_date
        apt.appointment_time = canon_time
        apt.status = AppointmentStatus.RESCHEDULED
        if payload.notes:
            apt.student_notes = payload.notes
        apt.updated_at = now_iso()

        linked_act = db.execute(
            select(StudentActivity).where(
                StudentActivity.student_id == apt.student_id,
                StudentActivity.activity_type == ActivityType.APPOINTMENT,
                StudentActivity.related_id == str(apt.id),
            )
        ).scalar_one_or_none()
        if linked_act:
            linked_act.activity_date = canon_date
            linked_act.updated_at = now_iso()

        if (canon_date != old_date or canon_time != old_time) and cp.user:
            notify_appointment_rescheduled(
                db, cp.user.id, current_user.name, canon_date, canon_time, related_id=str(apt.id)
            )

        db.commit()
        db.refresh(apt)
    return _serialize(apt)


@router.patch("/{apt_id}/cancel")
def cancel_appointment(
    apt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    apt = _get_apt_or_404(apt_id, db)
    _check_access(apt, current_user)
    if apt.status == AppointmentStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Cannot cancel a completed appointment.")

    old_status = apt.status
    apt.status = AppointmentStatus.CANCELLED
    apt.updated_at = now_iso()

    # Sync linked StudentActivity status
    linked_act = db.execute(
        select(StudentActivity).where(
            StudentActivity.student_id == apt.student_id,
            StudentActivity.activity_type == ActivityType.APPOINTMENT,
            StudentActivity.related_id == str(apt.id),
        )
    ).scalar_one_or_none()
    if linked_act:
        linked_act.status = ActivityStatus.CANCELLED
        linked_act.updated_at = now_iso()

    if old_status != AppointmentStatus.CANCELLED:
        if current_user.role == UserRole.STUDENT:
            if apt.counsellor and apt.counsellor.user:
                notify_appointment_cancelled_by_student(
                    db,
                    apt.counsellor.user.id,
                    current_user.name,
                    apt.appointment_date,
                    apt.appointment_time,
                    related_id=str(apt.id),
                )
        elif apt.student and apt.student.user:
            counsellor_name = _appointment_counsellor_name(apt)
            notify_appointment_cancelled(
                db,
                apt.student.user.id,
                counsellor_name,
                apt.appointment_date,
                apt.appointment_time,
                related_id=str(apt.id),
            )

    db.commit()
    return {"message": "Appointment cancelled."}


# ---------------------------------------------------------------------------
# Counsellor / Admin: status update (confirm, complete, etc.)
# ---------------------------------------------------------------------------
@router.patch("/{apt_id}/status")
def update_status(
    apt_id: int,
    payload: AppointmentStatusUpdateRequest,
    current_user: User = Depends(require_counsellor_or_admin),
    db: Session = Depends(get_db),
):
    apt = _get_apt_or_404(apt_id, db)
    _check_access(apt, current_user)

    try:
        new_status = AppointmentStatus(payload.status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {payload.status}")

    old_status = apt.status
    apt.status = new_status
    if payload.counsellor_notes:
        apt.counsellor_notes = payload.counsellor_notes
    apt.updated_at = now_iso()

    # Sync linked StudentActivity status
    linked_act = db.execute(
        select(StudentActivity).where(
            StudentActivity.student_id == apt.student_id,
            StudentActivity.activity_type == ActivityType.APPOINTMENT,
            StudentActivity.related_id == str(apt.id),
        )
    ).scalar_one_or_none()
    if linked_act:
        if new_status == AppointmentStatus.COMPLETED:
            linked_act.status = ActivityStatus.COMPLETED
            linked_act.updated_at = now_iso()
        elif new_status == AppointmentStatus.CANCELLED:
            linked_act.status = ActivityStatus.CANCELLED
            linked_act.updated_at = now_iso()

    if new_status == AppointmentStatus.COMPLETED:
        evaluate_achievements(db, apt.student_id)

    # Notify student only when status actually changes
    if new_status != old_status and apt.student and apt.student.user:
        counsellor_name = _appointment_counsellor_name(apt)
        if new_status == AppointmentStatus.CONFIRMED:
            notify_appointment_confirmed(
                db,
                apt.student.user.id,
                counsellor_name,
                apt.appointment_date,
                apt.appointment_time,
                related_id=str(apt.id),
            )
        elif new_status == AppointmentStatus.CANCELLED:
            notify_appointment_cancelled(
                db,
                apt.student.user.id,
                counsellor_name,
                apt.appointment_date,
                apt.appointment_time,
                related_id=str(apt.id),
            )
        elif new_status == AppointmentStatus.COMPLETED:
            notify_appointment_completed(
                db,
                apt.student.user.id,
                counsellor_name,
                apt.appointment_date,
                apt.appointment_time,
                related_id=str(apt.id),
            )

    log_action(
        db, "appointment_status_updated",
        actor_id=current_user.id, actor_role=current_user.role.value,
        resource_type="appointment", resource_id=str(apt_id),
        detail={"from": old_status.value, "to": new_status.value},
    )
    db.commit()
    return _serialize(apt)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _get_apt_or_404(apt_id: int, db: Session) -> Appointment:
    apt = db.get(Appointment, apt_id)
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    return apt


def _appointment_counsellor_name(apt: Appointment) -> str:
    if apt.counsellor and apt.counsellor.user:
        return apt.counsellor.user.name
    return "your counsellor"


def _check_access(apt: Appointment, user: User) -> None:
    if user.role == UserRole.ADMIN:
        return
    if user.role == UserRole.STUDENT:
        sp = user.student_profile
        if not sp or apt.student_id != sp.id:
            raise HTTPException(status_code=403, detail="Access denied.")
    elif user.role == UserRole.COUNSELLOR:
        cp = user.counsellor_profile
        if not cp or apt.counsellor_id != cp.id:
            raise HTTPException(status_code=403, detail="Access denied.")


def _create_activity(db: Session, student_id: int, apt: Appointment) -> None:
    category_map = {
        AppointmentType.FACE_TO_FACE: "Counselling",
        AppointmentType.CHAT: "Counselling",
        AppointmentType.LIVE: "Counselling",
    }
    sa = StudentActivity(
        student_id=student_id,
        title=f"Appointment – {apt.appointment_type.value.replace('-', ' ').title()}",
        description="Counselling appointment",
        activity_type=ActivityType.APPOINTMENT,
        category=category_map.get(apt.appointment_type, "Counselling"),
        status=ActivityStatus.PENDING,
        activity_date=apt.appointment_date,
        duration_minutes=apt.duration_minutes,
        points_earned=20 if apt.appointment_type == AppointmentType.FACE_TO_FACE else 15,
        related_id=str(apt.id),
        is_self_reported=False,
        created_at=now_iso(),
        updated_at=now_iso(),
    )
    db.add(sa)
