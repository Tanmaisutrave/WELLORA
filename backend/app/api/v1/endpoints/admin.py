"""
Admin portal endpoints – user management, services, audit logs, CSV export.
"""
from __future__ import annotations

import csv
import io

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import hash_password
from app.dependencies.auth import require_admin
from app.models.user import User, UserRole, StudentProfile, CounsellorProfile, AvailabilityStatus
from app.models.audit import AuditLog
from app.schemas.user import CreateUserRequest, UpdateUserStatusRequest
from app.utils.helpers import now_iso
from app.utils.audit import log_action

router = APIRouter(prefix="/admin", tags=["Admin"])


# ---------------------------------------------------------------------------
# Dashboard stats
# ---------------------------------------------------------------------------
@router.get("/dashboard")
def admin_dashboard(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from app.models.appointment import Appointment, AppointmentStatus
    from app.models.workshop import WorkshopRegistration
    from app.models.training import TrainingEnrollment

    total_students = db.execute(
        select(func.count()).where(User.role == UserRole.STUDENT, User.is_active == True)
    ).scalar_one()
    total_counsellors = db.execute(
        select(func.count()).where(User.role == UserRole.COUNSELLOR, User.is_active == True)
    ).scalar_one()
    total_sessions = db.execute(
        select(func.count()).where(Appointment.status == AppointmentStatus.COMPLETED)
    ).scalar_one()
    active_sessions = db.execute(
        select(func.count()).where(Appointment.status == AppointmentStatus.CONFIRMED)
    ).scalar_one()
    workshop_participants = db.execute(
        select(func.count(func.distinct(WorkshopRegistration.student_id)))
    ).scalar_one()
    training_enrollments = db.execute(select(func.count()).select_from(TrainingEnrollment)).scalar_one()
    pending_requests = db.execute(
        select(func.count()).where(
            Appointment.status == AppointmentStatus.PENDING
        )
    ).scalar_one()

    # Average wellbeing score (from students who have a score)
    avg_wb = db.execute(
        select(func.avg(StudentProfile.wellbeing_score)).where(
            StudentProfile.wellbeing_score.isnot(None)
        )
    ).scalar_one() or 0

    return {
        "total_students": total_students,
        "total_counsellors": total_counsellors,
        "total_sessions": total_sessions,
        "active_sessions": active_sessions,
        "workshop_participants": workshop_participants,
        "training_enrollments": training_enrollments,
        "pending_requests": pending_requests,
        "avg_wellbeing_score": round(avg_wb, 1),
    }


# ---------------------------------------------------------------------------
# User management
# ---------------------------------------------------------------------------
@router.get("/users")
def list_users(
    role: str = "",
    is_active: str = "",
    search: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = select(User)
    if role:
        q = q.where(User.role == role)
    if is_active in ("true", "false"):
        q = q.where(User.is_active == (is_active == "true"))
    if search:
        q = q.where(User.name.ilike(f"%{search}%") | User.email.ilike(f"%{search}%"))

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    users = db.execute(q.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {
        "items": [_fmt_user_summary(u) for u in users],
        "total": total, "page": page, "page_size": page_size,
    }


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(
    payload: CreateUserRequest,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.execute(select(User).where(User.email == payload.email.lower())).scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered.")

    try:
        role = UserRole(payload.role)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid role: {payload.role}")

    ts = now_iso()
    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        name=payload.name, role=role,
        phone=payload.phone, is_active=True,
        created_at=ts, updated_at=ts,
    )
    db.add(user)
    db.flush()

    if role == UserRole.STUDENT:
        if not payload.student_id:
            raise HTTPException(status_code=400, detail="student_id required for student role.")
        sp = StudentProfile(
            user_id=user.id,
            student_number=payload.student_id.upper(),
            department=payload.department or "General",
            year_of_study=payload.year or "1st Year",
            created_at=ts, updated_at=ts,
        )
        db.add(sp)
    elif role == UserRole.COUNSELLOR:
        cp = CounsellorProfile(
            user_id=user.id,
            title=payload.title or "Counsellor",
            availability_status=AvailabilityStatus.AVAILABLE,
            rating=0.0, total_sessions=0,
            created_at=ts, updated_at=ts,
        )
        db.add(cp)

    log_action(db, "user_created", actor_id=current_user.id, actor_role="admin",
               resource_type="user", resource_id=str(user.id),
               detail={"role": role.value, "email": payload.email})
    db.commit()
    db.refresh(user)
    return _fmt_user_summary(user)


@router.patch("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    payload: UpdateUserStatusRequest,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own account.")

    old_status = user.is_active
    user.is_active = payload.is_active
    user.updated_at = now_iso()

    log_action(db, "user_status_changed", actor_id=current_user.id, actor_role="admin",
               resource_type="user", resource_id=str(user_id),
               detail={"from": old_status, "to": payload.is_active})
    db.commit()
    return {"message": f"User {'activated' if payload.is_active else 'deactivated'}."}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account.")

    log_action(db, "user_deleted", actor_id=current_user.id, actor_role="admin",
               resource_type="user", resource_id=str(user_id),
               detail={"email": user.email, "role": user.role.value})
    db.delete(user)
    db.commit()
    return {"message": "User deleted."}


# ---------------------------------------------------------------------------
# Audit logs
# ---------------------------------------------------------------------------
@router.get("/audit-logs")
def get_audit_logs(
    action: str = "",
    page: int = 1,
    page_size: int = 50,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = select(AuditLog)
    if action:
        q = q.where(AuditLog.action.ilike(f"%{action}%"))
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    logs = db.execute(q.order_by(AuditLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {
        "items": [_fmt_log(log) for log in logs],
        "total": total, "page": page, "page_size": page_size,
    }


@router.get("/audit-logs/export-csv")
def export_audit_csv(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    logs = db.execute(select(AuditLog).order_by(AuditLog.created_at.desc())).scalars().all()
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=[
        "id", "actor_email", "actor_role", "action", "resource_type",
        "resource_id", "ip_address", "created_at"
    ])
    writer.writeheader()
    for log in logs:
        writer.writerow({
            "id": log.id, "actor_email": log.actor_email or "",
            "actor_role": log.actor_role or "", "action": log.action,
            "resource_type": log.resource_type or "", "resource_id": log.resource_id or "",
            "ip_address": log.ip_address or "", "created_at": str(log.created_at),
        })
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=audit_log.csv"},
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _fmt_user_summary(u: User) -> dict:
    sp = u.student_profile
    cp = u.counsellor_profile
    return {
        "id": u.id,
        "email": u.email,
        "name": u.name,
        "role": u.role.value,
        "is_active": u.is_active,
        "created_at": str(u.created_at),
        "student_number": sp.student_number if sp else None,
        "department": sp.department if sp else None,
        "year": sp.year_of_study if sp else None,
        "title": cp.title if cp else None,
        "availability_status": cp.availability_status.value if cp else None,
    }


def _fmt_log(log: AuditLog) -> dict:
    return {
        "id": log.id,
        "actor_email": log.actor_email,
        "actor_role": log.actor_role,
        "action": log.action,
        "resource_type": log.resource_type,
        "resource_id": log.resource_id,
        "detail": log.detail,
        "ip_address": log.ip_address,
        "created_at": str(log.created_at),
    }
