"""
Training programme endpoints – listing, enrolment, progress, certificates.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_student, require_admin
from app.models.user import User
from app.models.training import (
    Training, TrainingEnrollment, TrainingProgress, Certificate,
    EnrollmentStatus, TrainingStatus,
)
from app.models.activity import StudentActivity, ActivityType, ActivityStatus
from app.schemas.training import CreateTrainingRequest, UpdateTrainingRequest, UpdateProgressRequest
from app.services.notification_service import (
    notify_training_certificate_available,
    notify_training_completed,
    notify_training_enrollment,
    notify_training_module_completed,
)
from app.api.v1.endpoints.activities import evaluate_achievements
from app.utils.helpers import now_iso

router = APIRouter(prefix="/trainings", tags=["Trainings"])


def _fmt_training(t: Training) -> dict:
    return {
        "id": t.id,
        "title": t.title,
        "description": t.description,
        "category": t.category.value,
        "instructor": t.instructor,
        "duration": t.duration_hours,
        "modules": t.module_count,
        "level": t.level.value,
        "enrolled_count": t.enrolled_count,
        "capacity": t.capacity,
        "start_date": t.start_date,
        "end_date": t.end_date,
        "status": t.status.value,
        "tags": t.tags or [],
        "image_url": t.image_url,
    }


def _fmt_progress(prog: TrainingProgress, enroll: TrainingEnrollment | None) -> dict:
    cert_number = None
    if enroll and enroll.certificate:
        cert_number = enroll.certificate.certificate_number
    return {
        "training_id": prog.training_id,
        "student_id": prog.student_id,
        "enrolled_date": enroll.enrolled_date if enroll else "",
        "completed_modules": prog.completed_modules,
        "total_modules": prog.total_modules,
        "status": enroll.status.value if enroll else "enrolled",
        "completed_date": enroll.completed_date if enroll else None,
        "certificate_id": cert_number,
    }


@router.get("/")
def list_trainings(
    category: str = "",
    training_status: str = "",
    search: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = select(Training).where(Training.is_active == True)
    if category:
        q = q.where(Training.category == category)
    if training_status:
        q = q.where(Training.status == training_status)
    if search:
        q = q.where(Training.title.ilike(f"%{search}%"))

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = db.execute(q.order_by(Training.start_date.desc()).offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {"items": [_fmt_training(t) for t in items], "total": total, "page": page, "page_size": page_size}


@router.get("/my-progress")
def my_progress(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        return []
    enrollments = db.execute(
        select(TrainingEnrollment).where(TrainingEnrollment.student_id == sp.id)
    ).scalars().all()
    result = []
    for enroll in enrollments:
        prog = db.execute(
            select(TrainingProgress).where(
                TrainingProgress.training_id == enroll.training_id,
                TrainingProgress.student_id == sp.id,
            )
        ).scalar_one_or_none()
        if prog:
            result.append(_fmt_progress(prog, enroll))
    return result


@router.post("/{training_id}/enrol", status_code=status.HTTP_201_CREATED)
def enrol_training(
    training_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    t = db.get(Training, training_id)
    if not t or not t.is_active:
        raise HTTPException(status_code=404, detail="Training not found.")
    if t.status == TrainingStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Training has already completed.")
    if t.enrolled_count >= t.capacity:
        raise HTTPException(status_code=409, detail="Training is at full capacity.")

    existing = db.execute(
        select(TrainingEnrollment).where(
            TrainingEnrollment.training_id == training_id,
            TrainingEnrollment.student_id == sp.id,
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Already enrolled in this training.")

    ts = now_iso()
    today = ts[:10]

    enroll = TrainingEnrollment(
        training_id=training_id, student_id=sp.id,
        status=EnrollmentStatus.ENROLLED, enrolled_date=today,
        created_at=ts, updated_at=ts,
    )
    db.add(enroll)

    prog = TrainingProgress(
        training_id=training_id, student_id=sp.id,
        completed_modules=0, total_modules=t.module_count,
        created_at=ts, updated_at=ts,
    )
    db.add(prog)
    t.enrolled_count += 1

    activity = StudentActivity(
        student_id=sp.id,
        title=t.title,
        description=f"Enrolled in training: {t.title}",
        activity_type=ActivityType.TRAINING,
        category="Training",
        status=ActivityStatus.IN_PROGRESS,
        activity_date=today,
        duration_minutes=t.duration_hours * 60,
        points_earned=25,
        related_id=str(training_id),
        is_self_reported=False,
        created_at=ts, updated_at=ts,
    )
    db.add(activity)

    notify_training_enrollment(db, current_user.id, t.title, training_id=t.id)
    db.flush()
    evaluate_achievements(db, sp.id)
    db.commit()
    return {"message": "Successfully enrolled.", "training_id": training_id}


@router.patch("/{training_id}/progress")
def update_progress(
    training_id: int,
    payload: UpdateProgressRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    prog = db.execute(
        select(TrainingProgress).where(
            TrainingProgress.training_id == training_id,
            TrainingProgress.student_id == sp.id,
        )
    ).scalar_one_or_none()
    if not prog:
        raise HTTPException(status_code=404, detail="Progress record not found. Enrol first.")

    t = db.get(Training, training_id)
    if payload.completed_modules < 0:
        raise HTTPException(status_code=400, detail="Completed modules cannot be negative.")
    if payload.completed_modules > t.module_count:
        raise HTTPException(status_code=400, detail="Completed modules exceeds total modules.")

    old_completed = prog.completed_modules
    prog.completed_modules = payload.completed_modules
    prog.last_accessed = now_iso()
    prog.updated_at = now_iso()

    # Update enrollment status
    enroll = db.execute(
        select(TrainingEnrollment).where(
            TrainingEnrollment.training_id == training_id,
            TrainingEnrollment.student_id == sp.id,
        )
    ).scalar_one_or_none()

    if payload.completed_modules > old_completed and payload.completed_modules < t.module_count:
        notify_training_module_completed(
            db,
            current_user.id,
            t.title,
            payload.completed_modules,
            t.module_count,
            training_id=t.id,
        )

    if enroll:
        if payload.completed_modules == t.module_count:
            newly_completed = enroll.status != EnrollmentStatus.COMPLETED
            enroll.status = EnrollmentStatus.COMPLETED
            if not enroll.completed_date:
                enroll.completed_date = now_iso()[:10]

            if newly_completed:
                notify_training_completed(db, current_user.id, t.title, training_id=t.id)

            # Issue certificate if not already issued
            if not enroll.certificate_id:
                cert_number = f"CERT-TR{training_id:03d}-STU{sp.id:03d}"
                cert = Certificate(
                    student_id=sp.id, training_id=training_id,
                    certificate_number=cert_number,
                    issued_date=now_iso()[:10], is_valid=True,
                    created_at=now_iso(), updated_at=now_iso(),
                )
                db.add(cert)
                db.flush()
                enroll.certificate_id = cert.id
                notify_training_certificate_available(
                    db, current_user.id, t.title, cert_number, training_id=t.id
                )

            # Sync linked StudentActivity status
            linked_act = db.execute(
                select(StudentActivity).where(
                    StudentActivity.student_id == sp.id,
                    StudentActivity.activity_type == ActivityType.TRAINING,
                    StudentActivity.related_id == str(training_id),
                )
            ).scalar_one_or_none()
            if linked_act:
                linked_act.status = ActivityStatus.COMPLETED
                linked_act.updated_at = now_iso()
            db.flush()
            evaluate_achievements(db, sp.id)
        elif payload.completed_modules > 0 and enroll.status != EnrollmentStatus.COMPLETED:
            enroll.status = EnrollmentStatus.IN_PROGRESS

    db.commit()
    return _fmt_progress(prog, enroll)


# ---------------------------------------------------------------------------
# Admin
# ---------------------------------------------------------------------------
@router.post("/", dependencies=[Depends(require_admin)], status_code=status.HTTP_201_CREATED)
def create_training(payload: CreateTrainingRequest, db: Session = Depends(get_db)):
    from app.models.training import TrainingCategory, TrainingLevel
    t = Training(
        title=payload.title, description=payload.description,
        category=TrainingCategory(payload.category),
        instructor=payload.instructor,
        duration_hours=payload.duration_hours, module_count=payload.module_count,
        level=TrainingLevel(payload.level), enrolled_count=0,
        capacity=payload.capacity, start_date=payload.start_date,
        end_date=payload.end_date, status=TrainingStatus.UPCOMING,
        tags=payload.tags, image_url=payload.image_url, is_active=True,
        created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return _fmt_training(t)


@router.patch("/{training_id}", dependencies=[Depends(require_admin)])
def update_training(training_id: int, payload: UpdateTrainingRequest, db: Session = Depends(get_db)):
    t = db.get(Training, training_id)
    if not t:
        raise HTTPException(status_code=404, detail="Training not found.")
    for field, value in payload.model_dump(exclude_none=True).items():
        if field == "status":
            setattr(t, field, TrainingStatus(value))
        else:
            setattr(t, field, value)
    t.updated_at = now_iso()
    db.commit()
    return _fmt_training(t)


@router.delete("/{training_id}", dependencies=[Depends(require_admin)])
def archive_training(training_id: int, db: Session = Depends(get_db)):
    t = db.get(Training, training_id)
    if not t:
        raise HTTPException(status_code=404, detail="Training not found.")
    t.is_active = False
    db.commit()
    return {"message": "Training archived."}
