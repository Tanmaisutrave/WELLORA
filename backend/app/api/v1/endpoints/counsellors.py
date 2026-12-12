"""
Counsellor portal endpoints – dashboard, profile, availability, calendar.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_counsellor, require_admin
from app.models.user import User, CounsellorProfile
from app.models.appointment import Appointment, AppointmentStatus
from app.models.chat import ChatConversation
from app.schemas.availability import (
    TogglePeriodRequest,
    UnavailableDateCreateRequest,
    WeeklyAvailabilityUpdateRequest,
)
from app.schemas.user import UpdateCounsellorProfileRequest
from app.services.availability_service import (
    add_unavailable_date,
    get_available_slots,
    get_counsellor_schedule,
    remove_unavailable_date,
    save_weekly_availability,
    toggle_period_availability,
)
from app.utils.audit import log_action
from app.utils.helpers import now_iso, csv_to_list

router = APIRouter(prefix="/counsellors", tags=["Counsellors"])


def _fmt_counsellor_full(cp: CounsellorProfile) -> dict:
    u = cp.user
    return {
        "id": u.id if u else None,
        "counsellor_profile_id": cp.id,
        "email": u.email if u else "",
        "name": u.name if u else "",
        "role": "counsellor",
        "phone": u.phone if u else None,
        "avatar": u.avatar if u else None,
        "is_active": u.is_active if u else False,
        "created_at": str(u.created_at) if u else "",
        "title": cp.title,
        "bio": cp.bio,
        "experience": cp.experience_years,
        "qualifications": csv_to_list(cp.qualifications),
        "specialisations": csv_to_list(cp.specialisations),
        "languages": csv_to_list(cp.languages),
        "location": cp.office_location,
        "availability_status": cp.availability_status.value,
        "rating": cp.rating,
        "total_sessions": cp.total_sessions,
    }


@router.get("/dashboard")
def counsellor_dashboard(
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor profile not found.")

    from app.utils.helpers import today_str
    today = today_str()

    # Today's appointments
    today_apts = db.execute(
        select(Appointment).where(
            Appointment.counsellor_id == cp.id,
            Appointment.appointment_date == today,
            Appointment.status.in_([AppointmentStatus.CONFIRMED, AppointmentStatus.PENDING]),
        ).order_by(Appointment.appointment_time)
    ).scalars().all()

    # Pending requests
    pending = db.execute(
        select(func.count()).where(
            Appointment.counsellor_id == cp.id,
            Appointment.status == AppointmentStatus.PENDING,
        )
    ).scalar_one()

    # Total sessions completed
    completed = db.execute(
        select(func.count()).where(
            Appointment.counsellor_id == cp.id,
            Appointment.status == AppointmentStatus.COMPLETED,
        )
    ).scalar_one()

    # Active chat conversations
    active_chats = db.execute(
        select(func.count()).where(
            ChatConversation.counsellor_id == cp.id,
            ChatConversation.status == "active",
        )
    ).scalar_one()

    return {
        "counsellor": _fmt_counsellor_full(cp),
        "stats": {
            "today_appointments": len(today_apts),
            "pending_requests": pending,
            "completed_sessions": completed,
            "active_chats": active_chats,
        },
        "today_schedule": [_fmt_apt(a) for a in today_apts],
    }


@router.get("/profile")
def get_profile(current_user: User = Depends(require_counsellor)):
    cp = current_user.counsellor_profile
    return _fmt_counsellor_full(cp)


@router.patch("/profile")
def update_profile(
    payload: UpdateCounsellorProfileRequest,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor profile not found.")

    if payload.bio is not None:
        cp.bio = payload.bio
    if payload.phone is not None:
        current_user.phone = payload.phone
    if payload.availability_status is not None:
        from app.models.user import AvailabilityStatus
        try:
            cp.availability_status = AvailabilityStatus(payload.availability_status)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid availability status: {payload.availability_status}")

    cp.updated_at = now_iso()
    current_user.updated_at = now_iso()
    db.commit()
    return {"message": "Profile updated."}


@router.get("/calendar")
def get_calendar(
    month: str = "",
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    """Return all appointments for a month (YYYY-MM) for calendar rendering."""
    cp = current_user.counsellor_profile
    q = select(Appointment).where(Appointment.counsellor_id == cp.id)
    if month:
        q = q.where(Appointment.appointment_date.like(f"{month}%"))
    apts = db.execute(q.order_by(Appointment.appointment_date, Appointment.appointment_time)).scalars().all()
    return [_fmt_apt(a) for a in apts]


@router.get("/sessions")
def counsellor_sessions(
    apt_status: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    q = select(Appointment).where(Appointment.counsellor_id == cp.id)
    if apt_status:
        q = q.where(Appointment.status == apt_status)
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    apts = db.execute(q.order_by(Appointment.appointment_date.desc()).offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {"items": [_fmt_apt(a) for a in apts], "total": total, "page": page}


# ---------------------------------------------------------------------------
# Counsellor Availability Management (authenticated counsellor owns schedule)
# ---------------------------------------------------------------------------
@router.get("/availability")
def get_my_availability(
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor profile not found.")
    return get_counsellor_schedule(db, cp.id)


@router.put("/availability")
def update_my_availability(
    payload: WeeklyAvailabilityUpdateRequest,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor profile not found.")
    result = save_weekly_availability(db, cp, payload)
    log_action(
        db,
        "counsellor_availability_updated",
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        resource_type="counsellor_availability",
        resource_id=str(cp.id),
        detail={"timezone": result["timezone"]},
    )
    db.commit()
    return result


@router.patch("/availability/periods")
def toggle_my_availability_period(
    payload: TogglePeriodRequest,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor profile not found.")
    result = toggle_period_availability(db, cp, payload)
    log_action(
        db,
        "counsellor_availability_period_toggled",
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        resource_type="counsellor_availability",
        resource_id=str(cp.id),
        detail={"day_of_week": payload.day_of_week, "period": payload.period, "is_enabled": payload.is_enabled},
    )
    db.commit()
    return result


@router.post("/availability/unavailable-dates", status_code=status.HTTP_201_CREATED)
def add_my_unavailable_date(
    payload: UnavailableDateCreateRequest,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor profile not found.")
    created = add_unavailable_date(db, cp, payload.date, payload.reason)
    log_action(
        db,
        "counsellor_unavailable_date_added",
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        resource_type="counsellor_unavailable_date",
        resource_id=str(created["id"]),
        detail={"date": created["date"]},
    )
    db.commit()
    return created


@router.delete("/availability/unavailable-dates/{leave_id}")
def delete_my_unavailable_date(
    leave_id: int,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    cp = current_user.counsellor_profile
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor profile not found.")
    remove_unavailable_date(db, cp, leave_id)
    log_action(
        db,
        "counsellor_unavailable_date_removed",
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        resource_type="counsellor_unavailable_date",
        resource_id=str(leave_id),
    )
    db.commit()
    return {"message": "Unavailable date removed."}


# ---------------------------------------------------------------------------
# Public list (all portals can see counsellor list for booking)
# ---------------------------------------------------------------------------
@router.get("/")
def list_counsellors(db: Session = Depends(get_db)):
    profiles = db.execute(
        select(CounsellorProfile).where(
            CounsellorProfile.user.has(is_active=True)
        )
    ).scalars().all()
    return [_fmt_counsellor_full(cp) for cp in profiles]


@router.get("/{counsellor_id}/available-slots")
def get_counsellor_available_slots(
    counsellor_id: int,
    date: str = Query(..., description="Target date YYYY-MM-DD"),
    appointment_type: str = Query("face-to-face"),
    tz: str = Query("", description="Optional IANA timezone for slot display"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cp = db.get(CounsellorProfile, counsellor_id)
    if not cp or not cp.user or not cp.user.is_active:
        raise HTTPException(status_code=404, detail="Counsellor not found.")
    return get_available_slots(
        db,
        cp,
        date,
        appointment_type=appointment_type,
        target_tz_name=tz or None,
    )


@router.get("/{counsellor_id}")
def get_counsellor(counsellor_id: int, db: Session = Depends(get_db)):
    u = db.get(User, counsellor_id)
    if not u or u.role.value != "counsellor" or not u.counsellor_profile:
        raise HTTPException(status_code=404, detail="Counsellor not found.")
    return _fmt_counsellor_full(u.counsellor_profile)


# ---------------------------------------------------------------------------
# Admin
# ---------------------------------------------------------------------------
@router.get("/admin/list", dependencies=[Depends(require_admin)])
def admin_list_counsellors(db: Session = Depends(get_db)):
    profiles = db.execute(select(CounsellorProfile)).scalars().all()
    return [_fmt_counsellor_full(cp) for cp in profiles]


@router.get("/admin/{counsellor_profile_id}/availability", dependencies=[Depends(require_admin)])
def admin_get_counsellor_availability(
    counsellor_profile_id: int,
    db: Session = Depends(get_db),
):
    cp = db.get(CounsellorProfile, counsellor_profile_id)
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor not found.")
    return get_counsellor_schedule(db, cp.id)


@router.put("/admin/{counsellor_profile_id}/availability")
def admin_update_counsellor_availability(
    counsellor_profile_id: int,
    payload: WeeklyAvailabilityUpdateRequest,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    cp = db.get(CounsellorProfile, counsellor_profile_id)
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor not found.")
    result = save_weekly_availability(db, cp, payload)
    log_action(
        db,
        "admin_counsellor_availability_updated",
        actor_id=current_user.id,
        actor_role=current_user.role.value,
        resource_type="counsellor_availability",
        resource_id=str(cp.id),
        detail={"timezone": result["timezone"]},
    )
    db.commit()
    return result


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _fmt_apt(apt: Appointment) -> dict:
    student_name = apt.student.user.name if apt.student and apt.student.user else ""
    return {
        "id": apt.id,
        "student_id": apt.student_id,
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
