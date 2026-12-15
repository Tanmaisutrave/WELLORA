"""
Counselling requests, sessions, and campus locations.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_student, require_counsellor, require_admin
from app.models.user import User, UserRole, CounsellorProfile
from app.models.counselling import (
    CounsellingRequest, CounsellingSession, CounsellingLocation,
    RequestStatus, RequestType, SessionStatus,
)
from app.schemas.counselling import (
    CreateCounsellingRequestRequest, AssignCounsellingRequestRequest,
    SessionStatusUpdateRequest, CreateLocationRequest,
)
from app.services.notification_service import (
    notify_counselling_request_assigned,
    notify_counselling_request_cancelled,
    notify_counselling_request_submitted,
    notify_counselling_session_status_changed,
)
from app.utils.helpers import now_iso, csv_to_list

router = APIRouter(prefix="/counselling", tags=["Counselling"])


# ---------------------------------------------------------------------------
# Campus locations (public within authenticated context)
# ---------------------------------------------------------------------------
@router.get("/locations")
def get_locations(db: Session = Depends(get_db)):
    locations = db.execute(
        select(CounsellingLocation).where(CounsellingLocation.is_active == True)
    ).scalars().all()
    return [_fmt_location(loc) for loc in locations]


@router.post("/locations", dependencies=[Depends(require_admin)], status_code=status.HTTP_201_CREATED)
def create_location(payload: CreateLocationRequest, db: Session = Depends(get_db)):
    loc = CounsellingLocation(
        name=payload.name, building=payload.building, floor=payload.floor,
        room=payload.room, phone=payload.phone, email=payload.email,
        hours=payload.hours, counsellor_names=payload.counsellor_names,
        is_active=True, created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(loc)
    db.commit()
    db.refresh(loc)
    return _fmt_location(loc)


# ---------------------------------------------------------------------------
# Counsellor availability list
# ---------------------------------------------------------------------------
@router.get("/available-counsellors")
def available_counsellors(db: Session = Depends(get_db)):
    counsellors = db.execute(
        select(CounsellorProfile).where(
            CounsellorProfile.user.has(is_active=True)
        )
    ).scalars().all()
    return [_fmt_counsellor(c) for c in counsellors]


# ---------------------------------------------------------------------------
# Counselling requests
# ---------------------------------------------------------------------------
@router.post("/requests", status_code=status.HTTP_201_CREATED)
def create_request(
    payload: CreateCounsellingRequestRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    try:
        req_type = RequestType(payload.request_type)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid request type: {payload.request_type}")

    assigned_counsellor: CounsellorProfile | None = None
    if payload.counsellor_id is not None:
        assigned_counsellor = db.get(CounsellorProfile, payload.counsellor_id)
        if not assigned_counsellor or not assigned_counsellor.user or not assigned_counsellor.user.is_active:
            raise HTTPException(status_code=404, detail="Counsellor not found.")

    req = CounsellingRequest(
        student_id=sp.id,
        counsellor_id=payload.counsellor_id,
        request_type=req_type,
        status=RequestStatus.PENDING,
        reason=payload.reason,
        is_urgent=payload.is_urgent,
        created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(req)
    db.flush()

    if assigned_counsellor and assigned_counsellor.user:
        notify_counselling_request_submitted(
            db,
            assigned_counsellor.user.id,
            current_user.name,
            req.request_type.value,
            is_urgent=req.is_urgent,
            action_url="/counsellor/sessions",
            related_id=str(req.id),
        )
    else:
        # Unassigned requests are visible to admins in GET /counselling/requests;
        # fall back to active counsellors if no active admin exists.
        admins = db.execute(
            select(User).where(User.role == UserRole.ADMIN, User.is_active == True)
        ).scalars().all()
        if admins:
            for adm in admins:
                notify_counselling_request_submitted(
                    db,
                    adm.id,
                    current_user.name,
                    req.request_type.value,
                    is_urgent=req.is_urgent,
                    action_url="/admin/dashboard",
                    related_id=str(req.id),
                )
        else:
            counsellors = db.execute(
                select(User).where(User.role == UserRole.COUNSELLOR, User.is_active == True)
            ).scalars().all()
            for cou_user in counsellors:
                notify_counselling_request_submitted(
                    db,
                    cou_user.id,
                    current_user.name,
                    req.request_type.value,
                    is_urgent=req.is_urgent,
                    action_url="/counsellor/sessions",
                    related_id=str(req.id),
                )

    db.commit()
    db.refresh(req)
    return _fmt_request(req)


@router.get("/requests")
def list_requests(
    status_filter: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.STUDENT:
        sp = current_user.student_profile
        q = select(CounsellingRequest).where(CounsellingRequest.student_id == sp.id)
    elif current_user.role == UserRole.COUNSELLOR:
        cp = current_user.counsellor_profile
        q = select(CounsellingRequest).where(CounsellingRequest.counsellor_id == cp.id)
    else:
        q = select(CounsellingRequest)

    if status_filter:
        q = q.where(CounsellingRequest.status == status_filter)

    q = q.order_by(CounsellingRequest.created_at.desc())
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = db.execute(q.offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {"items": [_fmt_request(r) for r in items], "total": total, "page": page}


@router.patch("/requests/{req_id}/assign", dependencies=[Depends(require_counsellor)])
def assign_request(
    req_id: int,
    payload: AssignCounsellingRequestRequest,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    req = db.get(CounsellingRequest, req_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found.")
    cp = db.get(CounsellorProfile, payload.counsellor_id)
    if not cp or not cp.user or not cp.user.is_active:
        raise HTTPException(status_code=404, detail="Counsellor not found.")

    old_counsellor_id = req.counsellor_id
    old_status = req.status
    req.counsellor_id = payload.counsellor_id
    req.status = RequestStatus.ASSIGNED
    req.updated_at = now_iso()

    changed = (old_counsellor_id != payload.counsellor_id or old_status != RequestStatus.ASSIGNED)
    if changed:
        if req.student and req.student.user:
            notify_counselling_request_assigned(
                db,
                req.student.user.id,
                cp.user.name,
                req.request_type.value,
                action_url=_student_request_action_url(req.request_type),
                related_id=str(req.id),
            )
        if cp.user.id != current_user.id:
            notify_counselling_request_submitted(
                db,
                cp.user.id,
                req.student.user.name if req.student and req.student.user else "A student",
                req.request_type.value,
                is_urgent=req.is_urgent,
                action_url="/counsellor/sessions",
                related_id=str(req.id),
            )

    db.commit()
    return _fmt_request(req)


@router.patch("/requests/{req_id}/cancel")
def cancel_request(
    req_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    req = db.get(CounsellingRequest, req_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found.")
    if current_user.role == UserRole.STUDENT:
        sp = current_user.student_profile
        if not sp or req.student_id != sp.id:
            raise HTTPException(status_code=403, detail="Access denied.")
    elif current_user.role == UserRole.COUNSELLOR:
        cp = current_user.counsellor_profile
        if not cp or (req.counsellor_id is not None and req.counsellor_id != cp.id):
            raise HTTPException(status_code=403, detail="Access denied.")

    old_status = req.status
    req.status = RequestStatus.CANCELLED
    req.updated_at = now_iso()

    if old_status != RequestStatus.CANCELLED:
        if current_user.role == UserRole.STUDENT:
            if req.counsellor and req.counsellor.user:
                notify_counselling_request_cancelled(
                    db,
                    req.counsellor.user.id,
                    current_user.name,
                    req.request_type.value,
                    cancelled_by_student=True,
                    action_url="/counsellor/sessions",
                    related_id=str(req.id),
                )
        else:
            if req.student and req.student.user:
                actor_name = (
                    req.counsellor.user.name
                    if current_user.role == UserRole.COUNSELLOR and req.counsellor and req.counsellor.user
                    else (current_user.name if current_user.role == UserRole.COUNSELLOR else "an administrator")
                )
                notify_counselling_request_cancelled(
                    db,
                    req.student.user.id,
                    actor_name,
                    req.request_type.value,
                    cancelled_by_student=False,
                    action_url=_student_request_action_url(req.request_type),
                    related_id=str(req.id),
                )
            if current_user.role == UserRole.ADMIN and req.counsellor and req.counsellor.user:
                notify_counselling_request_cancelled(
                    db,
                    req.counsellor.user.id,
                    "an administrator",
                    req.request_type.value,
                    cancelled_by_student=False,
                    action_url="/counsellor/sessions",
                    related_id=str(req.id),
                )

    db.commit()
    return {"message": "Request cancelled."}


# ---------------------------------------------------------------------------
# Sessions (operational data only – no clinical notes exposed)
# ---------------------------------------------------------------------------
@router.get("/sessions")
def list_sessions(
    status_filter: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.COUNSELLOR:
        cp = current_user.counsellor_profile
        q = select(CounsellingSession).where(CounsellingSession.counsellor_id == cp.id)
    elif current_user.role == UserRole.ADMIN:
        q = select(CounsellingSession)
    else:
        raise HTTPException(status_code=403, detail="Students cannot list all sessions.")

    if status_filter:
        q = q.where(CounsellingSession.status == status_filter)

    q = q.order_by(CounsellingSession.session_date.desc())
    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = db.execute(q.offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {"items": [_fmt_session(s) for s in items], "total": total, "page": page}


@router.patch("/sessions/{session_id}/status", dependencies=[Depends(require_counsellor)])
def update_session_status(
    session_id: int,
    payload: SessionStatusUpdateRequest,
    current_user: User = Depends(require_counsellor),
    db: Session = Depends(get_db),
):
    session = db.get(CounsellingSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    cp = current_user.counsellor_profile
    if session.counsellor_id != cp.id:
        raise HTTPException(status_code=403, detail="Not your session.")
    try:
        new_status = SessionStatus(payload.status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {payload.status}")

    old_status = session.status
    session.status = new_status
    session.updated_at = now_iso()

    if new_status != old_status:
        student_user = _resolve_session_student_user(session)
        if student_user:
            notify_counselling_session_status_changed(
                db,
                student_user.id,
                current_user.name,
                session.session_date,
                new_status.value,
                related_id=str(session.id),
            )

    db.commit()
    return _fmt_session(session)


# ---------------------------------------------------------------------------
# Formatters
# ---------------------------------------------------------------------------
def _student_request_action_url(req_type: RequestType) -> str:
    return {
        RequestType.LIVE: "/student/live-counselling",
        RequestType.CHAT: "/student/chat",
        RequestType.FACE_TO_FACE: "/student/appointments",
    }.get(req_type, "/student/appointments")


def _resolve_session_student_user(session: CounsellingSession) -> User | None:
    if session.appointment and session.appointment.student and session.appointment.student.user:
        return session.appointment.student.user
    if session.request and session.request.student and session.request.student.user:
        return session.request.student.user
    return None


def _fmt_location(loc: CounsellingLocation) -> dict:
    return {
        "id": loc.id, "name": loc.name, "building": loc.building,
        "floor": loc.floor, "room": loc.room, "phone": loc.phone,
        "email": loc.email, "hours": loc.hours,
        "counsellors": csv_to_list(loc.counsellor_names),
    }


def _fmt_counsellor(cp: CounsellorProfile) -> dict:
    return {
        "id": cp.id,
        "user_id": cp.user_id,
        "name": cp.user.name if cp.user else "",
        "title": cp.title,
        "specialisations": csv_to_list(cp.specialisations),
        "availability_status": cp.availability_status.value,
        "rating": cp.rating,
        "total_sessions": cp.total_sessions,
        "location": cp.office_location,
    }


def _fmt_request(req: CounsellingRequest) -> dict:
    return {
        "id": req.id,
        "student_id": req.student_id,
        "counsellor_id": req.counsellor_id,
        "request_type": req.request_type.value,
        "status": req.status.value,
        "reason": req.reason,
        "is_urgent": req.is_urgent,
        "created_at": str(req.created_at),
    }


def _fmt_session(s: CounsellingSession) -> dict:
    # NEVER include clinical_notes in this response
    return {
        "id": s.id,
        "appointment_id": s.appointment_id,
        "counsellor_id": s.counsellor_id,
        "status": s.status.value,
        "session_date": s.session_date,
        "duration_minutes": s.duration_minutes,
        "created_at": str(s.created_at),
    }
