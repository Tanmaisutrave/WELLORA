"""
Workshop listing, registration, attendance, and admin management.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_student, require_admin
from app.models.user import StudentProfile, User, UserRole
from app.models.workshop import Workshop, WorkshopRegistration, RegistrationStatus, WorkshopStatus
from app.models.activity import StudentActivity, ActivityType, ActivityStatus
from app.schemas.workshop import CreateWorkshopRequest, UpdateWorkshopRequest
from app.services.notification_service import (
    notify_workshop_cancelled,
    notify_workshop_registration,
    notify_workshop_updated,
    notify_workshop_waitlist_promoted,
    notify_workshop_waitlisted,
)
from app.utils.helpers import now_iso

router = APIRouter(prefix="/workshops", tags=["Workshops"])


def _fmt_workshop(w: Workshop, reg_status: str | None = None) -> dict:
    return {
        "id": w.id,
        "title": w.title,
        "description": w.description,
        "facilitator": w.facilitator,
        "category": w.category.value,
        "date": w.workshop_date,
        "time": w.workshop_time,
        "duration": w.duration_minutes,
        "location": w.location,
        "mode": w.mode.value,
        "capacity": w.capacity,
        "registered": w.registered_count,
        "status": w.status.value,
        "tags": w.tags or [],
        "image_url": w.image_url,
        "registration_status": reg_status or "not-registered",
    }


@router.get("/")
def list_workshops(
    category: str = "",
    workshop_status: str = "",
    search: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = select(Workshop).where(Workshop.is_active == True)
    if category:
        q = q.where(Workshop.category == category)
    if workshop_status:
        q = q.where(Workshop.status == workshop_status)
    if search:
        q = q.where(Workshop.title.ilike(f"%{search}%"))

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    workshops = db.execute(q.order_by(Workshop.workshop_date.desc()).offset((page - 1) * page_size).limit(page_size)).scalars().all()

    # Inject registration status for students
    sp = None
    if current_user.role == UserRole.STUDENT:
        sp = current_user.student_profile

    result = []
    for w in workshops:
        reg_status = None
        if sp:
            reg = db.execute(
                select(WorkshopRegistration).where(
                    WorkshopRegistration.workshop_id == w.id,
                    WorkshopRegistration.student_id == sp.id,
                )
            ).scalar_one_or_none()
            reg_status = reg.status.value if reg else "not-registered"
        result.append(_fmt_workshop(w, reg_status))

    return {"items": result, "total": total, "page": page, "page_size": page_size}


@router.get("/{workshop_id}")
def get_workshop(
    workshop_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    w = db.get(Workshop, workshop_id)
    if not w or not w.is_active:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    reg_status = None
    if current_user.role == UserRole.STUDENT:
        sp = current_user.student_profile
        if sp:
            reg = db.execute(
                select(WorkshopRegistration).where(
                    WorkshopRegistration.workshop_id == w.id,
                    WorkshopRegistration.student_id == sp.id,
                )
            ).scalar_one_or_none()
            reg_status = reg.status.value if reg else "not-registered"
    return _fmt_workshop(w, reg_status)


@router.post("/{workshop_id}/register", status_code=status.HTTP_201_CREATED)
def register_workshop(
    workshop_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    w = db.execute(
        select(Workshop).where(Workshop.id == workshop_id).with_for_update()
    ).scalar_one_or_none()
    if not w or not w.is_active:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    if w.status == WorkshopStatus.COMPLETED or w.status == WorkshopStatus.CANCELLED:
        raise HTTPException(status_code=400, detail="Cannot register for a completed or cancelled workshop.")

    existing = db.execute(
        select(WorkshopRegistration).where(
            WorkshopRegistration.workshop_id == workshop_id,
            WorkshopRegistration.student_id == sp.id,
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Already registered for this workshop.")

    reg_status = RegistrationStatus.WAITLISTED if w.registered_count >= w.capacity else RegistrationStatus.REGISTERED
    ts = now_iso()

    reg = WorkshopRegistration(
        workshop_id=workshop_id,
        student_id=sp.id,
        status=reg_status,
        registered_at=ts,
        created_at=ts, updated_at=ts,
    )
    db.add(reg)
    if reg_status == RegistrationStatus.REGISTERED:
        w.registered_count += 1

    # Activity record
    activity = StudentActivity(
        student_id=sp.id,
        title=w.title,
        description=f"Registered for workshop: {w.title}",
        activity_type=ActivityType.WORKSHOP,
        category="Workshop",
        status=ActivityStatus.PENDING,
        activity_date=w.workshop_date,
        duration_minutes=w.duration_minutes,
        points_earned=15,
        related_id=str(workshop_id),
        is_self_reported=False,
        created_at=ts, updated_at=ts,
    )
    db.add(activity)

    # Notification
    if reg_status == RegistrationStatus.REGISTERED:
        notify_workshop_registration(db, current_user.id, w.title, workshop_id=w.id)
    else:
        notify_workshop_waitlisted(db, current_user.id, w.title, workshop_id=w.id)
    db.commit()

    return {"message": "Successfully registered.", "status": reg_status.value}


@router.delete("/{workshop_id}/register")
def unregister_workshop(
    workshop_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    w = db.execute(
        select(Workshop).where(Workshop.id == workshop_id).with_for_update()
    ).scalar_one_or_none()
    reg = db.execute(
        select(WorkshopRegistration).where(
            WorkshopRegistration.workshop_id == workshop_id,
            WorkshopRegistration.student_id == sp.id,
        )
    ).scalar_one_or_none()
    if not reg:
        raise HTTPException(status_code=404, detail="Registration not found.")

    was_registered = reg.status == RegistrationStatus.REGISTERED
    db.delete(reg)
    db.flush()

    if w and was_registered:
        w.registered_count = max(0, w.registered_count - 1)
        _promote_waitlisted_students(db, w)

    db.commit()
    return {"message": "Unregistered from workshop."}


# ---------------------------------------------------------------------------
# Admin
# ---------------------------------------------------------------------------
@router.post("/", dependencies=[Depends(require_admin)], status_code=status.HTTP_201_CREATED)
def create_workshop(payload: CreateWorkshopRequest, db: Session = Depends(get_db)):
    from app.models.workshop import WorkshopCategory, WorkshopMode
    w = Workshop(
        title=payload.title, description=payload.description, facilitator=payload.facilitator,
        category=WorkshopCategory(payload.category),
        workshop_date=payload.date, workshop_time=payload.time,
        duration_minutes=payload.duration_minutes, location=payload.location,
        mode=WorkshopMode(payload.mode), capacity=payload.capacity,
        registered_count=0, status=WorkshopStatus.UPCOMING,
        tags=payload.tags, image_url=payload.image_url, is_active=True,
        created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(w)
    db.commit()
    db.refresh(w)
    return _fmt_workshop(w)


@router.patch("/{workshop_id}", dependencies=[Depends(require_admin)])
def update_workshop(workshop_id: int, payload: UpdateWorkshopRequest, db: Session = Depends(get_db)):
    from app.models.workshop import WorkshopMode
    w = db.execute(
        select(Workshop).where(Workshop.id == workshop_id).with_for_update()
    ).scalar_one_or_none()
    if not w:
        raise HTTPException(status_code=404, detail="Workshop not found.")

    old_snapshot = {
        "title": w.title,
        "description": w.description,
        "facilitator": w.facilitator,
        "date": w.workshop_date,
        "time": w.workshop_time,
        "duration_minutes": w.duration_minutes,
        "location": w.location,
        "mode": w.mode,
        "status": w.status,
    }
    old_capacity = w.capacity

    for field, value in payload.model_dump(exclude_none=True).items():
        if field == "date":
            w.workshop_date = value
        elif field == "time":
            w.workshop_time = value
        elif field == "mode":
            try:
                w.mode = WorkshopMode(value)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid workshop mode: {value}")
        elif field == "status":
            try:
                w.status = WorkshopStatus(value)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid workshop status: {value}")
        else:
            setattr(w, field, value)

    became_cancelled = (
        w.status == WorkshopStatus.CANCELLED
        and old_snapshot["status"] != WorkshopStatus.CANCELLED
    )
    field_labels = {
        "title": "title",
        "description": "description",
        "facilitator": "facilitator",
        "date": "date",
        "time": "time",
        "duration_minutes": "duration",
        "location": "location",
        "mode": "mode",
        "status": "status",
    }
    new_snapshot = {
        "title": w.title,
        "description": w.description,
        "facilitator": w.facilitator,
        "date": w.workshop_date,
        "time": w.workshop_time,
        "duration_minutes": w.duration_minutes,
        "location": w.location,
        "mode": w.mode,
        "status": w.status,
    }
    changed_fields = [
        label for key, label in field_labels.items() if new_snapshot[key] != old_snapshot[key]
    ]

    w.updated_at = now_iso()

    if became_cancelled:
        for reg in _active_workshop_registrations(db, w.id):
            notify_workshop_cancelled(db, reg.student.user.id, w.title, w.workshop_date, workshop_id=w.id)
    else:
        if changed_fields and w.is_active:
            for reg in _active_workshop_registrations(db, w.id):
                notify_workshop_updated(db, reg.student.user.id, w.title, changed_fields, workshop_id=w.id)
        if w.capacity > old_capacity and w.is_active:
            _promote_waitlisted_students(db, w)

    db.commit()
    return _fmt_workshop(w)


@router.delete("/{workshop_id}", dependencies=[Depends(require_admin)])
def archive_workshop(workshop_id: int, db: Session = Depends(get_db)):
    w = db.execute(
        select(Workshop).where(Workshop.id == workshop_id).with_for_update()
    ).scalar_one_or_none()
    if not w:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    was_active = w.is_active
    w.is_active = False
    w.updated_at = now_iso()
    if was_active and w.status in (WorkshopStatus.UPCOMING, WorkshopStatus.ONGOING):
        for reg in _active_workshop_registrations(db, w.id):
            notify_workshop_cancelled(db, reg.student.user.id, w.title, w.workshop_date, workshop_id=w.id)
    db.commit()
    return {"message": "Workshop archived."}


def _active_workshop_registrations(db: Session, workshop_id: int) -> list[WorkshopRegistration]:
    return (
        db.execute(
            select(WorkshopRegistration)
            .join(StudentProfile, WorkshopRegistration.student_id == StudentProfile.id)
            .join(User, StudentProfile.user_id == User.id)
            .where(
                WorkshopRegistration.workshop_id == workshop_id,
                WorkshopRegistration.status.in_([RegistrationStatus.REGISTERED, RegistrationStatus.WAITLISTED]),
                User.is_active == True,
            )
        )
        .scalars()
        .all()
    )


def _promote_waitlisted_students(db: Session, w: Workshop) -> int:
    """Promote eligible FIFO waitlisted students while seats remain available."""
    if not w.is_active or w.status not in (WorkshopStatus.UPCOMING, WorkshopStatus.ONGOING):
        return 0
    available_seats = w.capacity - w.registered_count
    if available_seats <= 0:
        return 0

    waitlisted = (
        db.execute(
            select(WorkshopRegistration)
            .join(StudentProfile, WorkshopRegistration.student_id == StudentProfile.id)
            .join(User, StudentProfile.user_id == User.id)
            .where(
                WorkshopRegistration.workshop_id == w.id,
                WorkshopRegistration.status == RegistrationStatus.WAITLISTED,
                User.is_active == True,
            )
            .order_by(WorkshopRegistration.registered_at.asc(), WorkshopRegistration.id.asc())
            .limit(available_seats)
        )
        .scalars()
        .all()
    )
    ts = now_iso()
    for w_reg in waitlisted:
        w_reg.status = RegistrationStatus.REGISTERED
        w_reg.updated_at = ts
        w.registered_count += 1
        notify_workshop_waitlist_promoted(db, w_reg.student.user.id, w.title, workshop_id=w.id)
    return len(waitlisted)
