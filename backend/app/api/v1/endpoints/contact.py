"""
Public Contact submission and Admin Contact Enquiry management endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import limiter
from app.dependencies.auth import require_admin
from app.models.contact import ContactEnquiry, EnquiryStatus
from app.models.user import User
from app.schemas.contact import ContactSubmitRequest, UpdateContactEnquiryRequest
from app.utils.audit import log_action
from app.utils.helpers import now_iso

router = APIRouter(prefix="/contact", tags=["Contact"])


def _fmt_enquiry(item: ContactEnquiry) -> dict:
    return {
        "id": item.id,
        "name": item.name,
        "email": item.email,
        "phone": item.phone,
        "subject": item.subject,
        "message": item.message,
        "status": item.status.value,
        "admin_response": item.admin_response,
        "responded_by_id": item.responded_by_id,
        "responded_at": item.responded_at,
        "created_at": str(item.created_at) if item.created_at else "",
        "updated_at": str(item.updated_at) if item.updated_at else "",
    }


# ---------------------------------------------------------------------------
# Public: submit contact enquiry (rate-limited, no auth required)
# ---------------------------------------------------------------------------
@router.post("/", status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def submit_contact_enquiry(
    request: Request,
    response: Response,
    payload: ContactSubmitRequest,
    db: Session = Depends(get_db),
):
    ts = now_iso()
    enquiry = ContactEnquiry(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        subject=payload.subject,
        message=payload.message,
        status=EnquiryStatus.NEW,
        created_at=ts,
        updated_at=ts,
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)

    return {
        "id": enquiry.id,
        "status": enquiry.status.value,
        "message": "Your enquiry has been received. Our team will respond within 1–2 working days.",
        "created_at": str(enquiry.created_at),
    }


# ---------------------------------------------------------------------------
# Admin: list, inspect, and manage contact enquiries
# ---------------------------------------------------------------------------
@router.get("/admin", dependencies=[Depends(require_admin)])
def list_contact_enquiries(
    status_filter: str = "",
    search: str = "",
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
):
    q = select(ContactEnquiry)
    if status_filter:
        try:
            enum_status = EnquiryStatus(status_filter)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status filter: {status_filter}")
        q = q.where(ContactEnquiry.status == enum_status)

    if search:
        term = f"%{search.strip()}%"
        q = q.where(
            ContactEnquiry.name.ilike(term)
            | ContactEnquiry.email.ilike(term)
            | ContactEnquiry.subject.ilike(term)
        )

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = db.execute(
        q.order_by(ContactEnquiry.created_at.desc(), ContactEnquiry.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).scalars().all()

    counts = {
        s.value: db.execute(
            select(func.count()).where(ContactEnquiry.status == s)
        ).scalar_one()
        for s in EnquiryStatus
    }

    return {
        "items": [_fmt_enquiry(i) for i in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "counts": counts,
    }


@router.get("/admin/{enquiry_id}", dependencies=[Depends(require_admin)])
def get_contact_enquiry(enquiry_id: int, db: Session = Depends(get_db)):
    enquiry = db.get(ContactEnquiry, enquiry_id)
    if not enquiry:
        raise HTTPException(status_code=404, detail="Contact enquiry not found.")
    return _fmt_enquiry(enquiry)


@router.patch("/admin/{enquiry_id}")
def update_contact_enquiry(
    enquiry_id: int,
    payload: UpdateContactEnquiryRequest,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    enquiry = db.get(ContactEnquiry, enquiry_id)
    if not enquiry:
        raise HTTPException(status_code=404, detail="Contact enquiry not found.")

    old_status = enquiry.status.value
    if payload.status is not None:
        try:
            enquiry.status = EnquiryStatus(payload.status)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid enquiry status: {payload.status}")

    if payload.admin_response is not None:
        enquiry.admin_response = payload.admin_response
        enquiry.responded_by_id = current_user.id
        enquiry.responded_at = now_iso()

    if payload.status == EnquiryStatus.RESOLVED.value and not enquiry.responded_at:
        enquiry.responded_by_id = current_user.id
        enquiry.responded_at = now_iso()

    enquiry.updated_at = now_iso()

    # Log only non-PII metadata (never log full message or visitor email)
    log_action(
        db,
        action="contact_enquiry_updated",
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role.value,
        resource_type="contact_enquiry",
        resource_id=str(enquiry.id),
        detail={
            "from_status": old_status,
            "to_status": enquiry.status.value,
            "response_recorded": bool(payload.admin_response),
        },
    )
    db.commit()
    db.refresh(enquiry)
    return _fmt_enquiry(enquiry)
