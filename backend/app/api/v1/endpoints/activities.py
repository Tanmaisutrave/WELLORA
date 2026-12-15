"""
Activity tracking – student personal history and admin monitoring.
HIGH PRIORITY: Students can only self-complete is_self_reported activities.
Admin activity stats NEVER expose clinical counselling content.
"""
from __future__ import annotations

import csv
import io
from datetime import datetime

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_student, require_admin
from app.models.user import StudentProfile, User
from app.models.activity import StudentActivity, Achievement, StudentAchievement, ActivityStatus, ActivityType
from app.models.training import TrainingEnrollment, EnrollmentStatus
from app.models.workshop import WorkshopRegistration, RegistrationStatus
from app.services.notification_service import notify_achievement_unlocked
from app.utils.helpers import now_iso

router = APIRouter(prefix="/activities", tags=["Activities"])


class LogSelfHelpActivityRequest(BaseModel):
    title: str
    description: Optional[str] = None
    category: str = "Self-Help"
    duration_minutes: Optional[int] = 10
    related_id: Optional[str] = None


# ---------------------------------------------------------------------------
# Student: personal activity history
# ---------------------------------------------------------------------------
@router.get("/my")
def my_activities(
    activity_status: str = "",
    activity_type: str = "",
    category: str = "",
    date_from: str = "",
    date_to: str = "",
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        return {"items": [], "total": 0}

    q = select(StudentActivity).where(StudentActivity.student_id == sp.id)
    if activity_status:
        q = q.where(StudentActivity.status == activity_status)
    if activity_type:
        q = q.where(StudentActivity.activity_type == activity_type)
    if category:
        q = q.where(StudentActivity.category.ilike(f"%{category}%"))
    if date_from:
        q = q.where(StudentActivity.activity_date >= date_from)
    if date_to:
        q = q.where(StudentActivity.activity_date <= date_to)

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = db.execute(
        q.order_by(StudentActivity.activity_date.desc())
        .offset((page - 1) * page_size).limit(page_size)
    ).scalars().all()

    return {
        "items": [_fmt_activity(a) for a in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/my/summary")
def activity_summary(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        return {}

    base_q = select(StudentActivity).where(StudentActivity.student_id == sp.id)

    total = db.execute(select(func.count()).select_from(base_q.subquery())).scalar_one()
    completed = db.execute(
        select(func.count()).where(
            StudentActivity.student_id == sp.id,
            StudentActivity.status == ActivityStatus.COMPLETED,
        )
    ).scalar_one()
    pending = db.execute(
        select(func.count()).where(
            StudentActivity.student_id == sp.id,
            StudentActivity.status == ActivityStatus.PENDING,
        )
    ).scalar_one()
    in_progress = db.execute(
        select(func.count()).where(
            StudentActivity.student_id == sp.id,
            StudentActivity.status == ActivityStatus.IN_PROGRESS,
        )
    ).scalar_one()
    total_points = db.execute(
        select(func.sum(StudentActivity.points_earned)).where(
            StudentActivity.student_id == sp.id,
            StudentActivity.status == ActivityStatus.COMPLETED,
        )
    ).scalar_one() or 0

    # Weekly chart data (last 6 weeks)
    weekly_data = _get_weekly_data(db, sp.id)
    # Monthly chart data (last 6 months)
    monthly_data = _get_monthly_data(db, sp.id)

    return {
        "total": total,
        "completed": completed,
        "pending": pending,
        "in_progress": in_progress,
        "total_points": total_points,
        "weekly_data": weekly_data,
        "monthly_data": monthly_data,
    }


@router.patch("/my/{activity_id}/complete")
def complete_activity(
    activity_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    activity = db.get(StudentActivity, activity_id)
    if not activity or activity.student_id != sp.id:
        raise HTTPException(status_code=404, detail="Activity not found.")
    if not activity.is_self_reported:
        raise HTTPException(
            status_code=403,
            detail="This activity requires counsellor or administrator verification."
        )
    if activity.status == ActivityStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Activity already completed.")

    activity.status = ActivityStatus.COMPLETED
    activity.updated_at = now_iso()
    db.flush()
    evaluate_achievements(db, sp.id)
    db.commit()
    return _fmt_activity(activity)


@router.post("/my/self-help", status_code=status.HTTP_201_CREATED)
def log_self_help_activity(
    payload: LogSelfHelpActivityRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    ts = now_iso()
    today = ts[:10]

    # Prevent duplicate self-help completion on the same day for the same exercise
    if payload.related_id:
        existing = db.execute(
            select(StudentActivity).where(
                StudentActivity.student_id == sp.id,
                StudentActivity.activity_type == ActivityType.SELF_HELP,
                StudentActivity.related_id == str(payload.related_id),
                StudentActivity.activity_date == today,
                StudentActivity.status == ActivityStatus.COMPLETED,
            )
        ).scalar_one_or_none()
        if existing:
            return _fmt_activity(existing)

    activity = StudentActivity(
        student_id=sp.id,
        title=payload.title.strip(),
        description=payload.description or f"Completed self-help exercise: {payload.title.strip()}",
        activity_type=ActivityType.SELF_HELP,
        category=payload.category or "Self-Help",
        status=ActivityStatus.COMPLETED,
        activity_date=today,
        duration_minutes=payload.duration_minutes,
        points_earned=10,
        related_id=str(payload.related_id) if payload.related_id else None,
        is_self_reported=True,
        created_at=ts,
        updated_at=ts,
    )
    db.add(activity)
    db.flush()
    evaluate_achievements(db, sp.id)
    db.commit()
    db.refresh(activity)
    return _fmt_activity(activity)


# ---------------------------------------------------------------------------
# Student: achievements
# ---------------------------------------------------------------------------
@router.get("/my/achievements")
def my_achievements(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    all_achievements = db.execute(
        select(Achievement).where(Achievement.is_active == True)
    ).scalars().all()

    earned_ids = {
        sa.achievement_id
        for sa in db.execute(
            select(StudentAchievement).where(StudentAchievement.student_id == sp.id)
        ).scalars().all()
    }
    earned_dates = {
        sa.achievement_id: sa.earned_at
        for sa in db.execute(
            select(StudentAchievement).where(StudentAchievement.student_id == sp.id)
        ).scalars().all()
    }

    return [
        {
            "id": a.id,
            "title": a.title,
            "description": a.description,
            "icon": a.icon,
            "category": a.category,
            "is_earned": a.id in earned_ids,
            "earned_at": earned_dates.get(a.id),
        }
        for a in all_achievements
    ]


# ---------------------------------------------------------------------------
# Admin: platform-wide activity monitoring
# ---------------------------------------------------------------------------
@router.get("/admin/stats", dependencies=[Depends(require_admin)])
def admin_activity_stats(
    date_from: str = "",
    date_to: str = "",
    category: str = "",
    db: Session = Depends(get_db),
):
    q = select(StudentActivity)
    if date_from:
        q = q.where(StudentActivity.activity_date >= date_from)
    if date_to:
        q = q.where(StudentActivity.activity_date <= date_to)
    if category:
        q = q.where(StudentActivity.category.ilike(f"%{category}%"))

    all_acts = db.execute(q).scalars().all()
    total = len(all_acts)
    completed = sum(1 for a in all_acts if a.status == ActivityStatus.COMPLETED)
    completion_rate = round((completed / total * 100) if total > 0 else 0, 1)

    # By category — NEVER includes clinical counselling notes/content
    cat_map: dict[str, dict] = {}
    for a in all_acts:
        cat = a.category or "Other"
        if cat not in cat_map:
            cat_map[cat] = {"category": cat, "count": 0, "completed": 0, "pending": 0}
        cat_map[cat]["count"] += 1
        if a.status == ActivityStatus.COMPLETED:
            cat_map[cat]["completed"] += 1
        elif a.status == ActivityStatus.PENDING:
            cat_map[cat]["pending"] += 1

    return {
        "total_activities": total,
        "total_participation": len({a.student_id for a in all_acts}),
        "completion_rate": completion_rate,
        "by_category": list(cat_map.values()),
        "weekly_trend": _get_admin_weekly_trend(all_acts),
        "monthly_trend": _get_admin_monthly_trend(all_acts),
    }


@router.get("/admin/list", dependencies=[Depends(require_admin)])
def admin_list_activities(
    student_id: int = 0,
    category: str = "",
    activity_status: str = "",
    date_from: str = "",
    date_to: str = "",
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
):
    q = select(StudentActivity)
    if student_id:
        q = q.where(StudentActivity.student_id == student_id)
    if category:
        q = q.where(StudentActivity.category.ilike(f"%{category}%"))
    if activity_status:
        q = q.where(StudentActivity.status == activity_status)
    if date_from:
        q = q.where(StudentActivity.activity_date >= date_from)
    if date_to:
        q = q.where(StudentActivity.activity_date <= date_to)

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = db.execute(
        q.order_by(StudentActivity.activity_date.desc())
        .offset((page - 1) * page_size).limit(page_size)
    ).scalars().all()

    return {
        "items": [_fmt_activity(a) for a in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/admin/export-csv", dependencies=[Depends(require_admin)])
def export_activities_csv(
    date_from: str = "",
    date_to: str = "",
    category: str = "",
    db: Session = Depends(get_db),
):
    q = select(StudentActivity)
    if date_from:
        q = q.where(StudentActivity.activity_date >= date_from)
    if date_to:
        q = q.where(StudentActivity.activity_date <= date_to)
    if category:
        q = q.where(StudentActivity.category.ilike(f"%{category}%"))

    items = db.execute(q.order_by(StudentActivity.activity_date)).scalars().all()

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=[
        "id", "student_id", "title", "type", "category", "status",
        "date", "duration_minutes", "points_earned", "created_at"
    ])
    writer.writeheader()
    for a in items:
        writer.writerow({
            "id": a.id, "student_id": a.student_id, "title": a.title,
            "type": a.activity_type.value, "category": a.category or "",
            "status": a.status.value, "date": a.activity_date,
            "duration_minutes": a.duration_minutes or "",
            "points_earned": a.points_earned,
            "created_at": str(a.created_at),
        })

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=activities_export.csv"},
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _fmt_activity(a: StudentActivity) -> dict:
    return {
        "id": a.id,
        "student_id": a.student_id,
        "type": a.activity_type.value,
        "title": a.title,
        "description": a.description,
        "status": a.status.value,
        "date": a.activity_date,
        "duration": a.duration_minutes,
        "category": a.category,
        "related_id": a.related_id,
        "points": a.points_earned,
        "created_at": str(a.created_at),
        "is_self_reported": a.is_self_reported,
    }


def _get_weekly_data(db: Session, student_id: int) -> list:
    rows = db.execute(
        select(StudentActivity.activity_date, StudentActivity.status)
        .where(StudentActivity.student_id == student_id)
        .order_by(StudentActivity.activity_date)
    ).all()
    # Simple week bucketing
    from collections import defaultdict
    weeks: dict[str, dict] = defaultdict(lambda: {"completed": 0, "pending": 0, "total": 0})
    for row in rows:
        try:
            dt = datetime.strptime(row.activity_date, "%Y-%m-%d")
            iso = dt.isocalendar()
            week_key = f"W{iso[1]} {iso[0]}"
        except Exception:
            week_key = "Unknown"
        weeks[week_key]["total"] += 1
        if row.status == ActivityStatus.COMPLETED:
            weeks[week_key]["completed"] += 1
        else:
            weeks[week_key]["pending"] += 1

    return [{"week": k, **v} for k, v in list(weeks.items())[-6:]]


def _get_monthly_data(db: Session, student_id: int) -> list:
    rows = db.execute(
        select(StudentActivity.activity_date, StudentActivity.status)
        .where(StudentActivity.student_id == student_id)
    ).all()
    from collections import defaultdict
    months: dict[str, dict] = defaultdict(lambda: {"completed": 0, "pending": 0})
    MONTH_ABBR = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    for row in rows:
        try:
            dt = datetime.strptime(row.activity_date, "%Y-%m-%d")
            m = MONTH_ABBR[dt.month]
        except Exception:
            m = "Unknown"
        if row.status == ActivityStatus.COMPLETED:
            months[m]["completed"] += 1
        else:
            months[m]["pending"] += 1

    return [{"month": k, **v} for k, v in list(months.items())[-6:]]


def _get_admin_weekly_trend(rows: list[StudentActivity]) -> list:
    from collections import defaultdict
    weeks: dict[str, set] = defaultdict(set)
    week_counts: dict[str, int] = defaultdict(int)
    for row in sorted(rows, key=lambda r: r.activity_date):
        try:
            dt = datetime.strptime(row.activity_date, "%Y-%m-%d")
            iso = dt.isocalendar()
            wk = f"W{iso[1]}"
        except Exception:
            wk = "Unknown"
        weeks[wk].add(row.student_id)
        week_counts[wk] += 1
    return [
        {"week": k, "students": len(weeks[k]), "activities": week_counts[k]}
        for k in list(weeks.keys())[-6:]
    ]


def _get_admin_monthly_trend(rows: list[StudentActivity]) -> list:
    from collections import defaultdict
    MONTH_ABBR = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    months: dict[str, dict] = defaultdict(lambda: {"completed": 0, "pending": 0})
    for a in sorted(rows, key=lambda r: r.activity_date):
        try:
            dt = datetime.strptime(a.activity_date, "%Y-%m-%d")
            m = MONTH_ABBR[dt.month]
        except Exception:
            m = "Unknown"
        if a.status == ActivityStatus.COMPLETED:
            months[m]["completed"] += 1
        else:
            months[m]["pending"] += 1
    return [{"month": k, **v} for k, v in list(months.items())[-6:]]


def evaluate_achievements(db: Session, student_id: int) -> None:
    """Check and award any newly qualified achievements for a student."""
    active_achievements = db.execute(
        select(Achievement).where(Achievement.is_active == True)
    ).scalars().all()
    if not active_achievements:
        return

    earned_ids = {
        sa.achievement_id
        for sa in db.execute(
            select(StudentAchievement).where(StudentAchievement.student_id == student_id)
        ).scalars().all()
    }

    total_completed = db.execute(
        select(func.count()).where(
            StudentActivity.student_id == student_id,
            StudentActivity.status == ActivityStatus.COMPLETED,
        )
    ).scalar_one()
    self_help_completed = db.execute(
        select(func.count()).where(
            StudentActivity.student_id == student_id,
            StudentActivity.activity_type == ActivityType.SELF_HELP,
            StudentActivity.status == ActivityStatus.COMPLETED,
        )
    ).scalar_one()
    workshops_attended = db.execute(
        select(func.count()).where(
            WorkshopRegistration.student_id == student_id,
            WorkshopRegistration.status == RegistrationStatus.ATTENDED,
        )
    ).scalar_one()
    trainings_enrolled = db.execute(
        select(func.count()).where(
            TrainingEnrollment.student_id == student_id,
        )
    ).scalar_one()
    trainings_completed = db.execute(
        select(func.count()).where(
            TrainingEnrollment.student_id == student_id,
            TrainingEnrollment.status == EnrollmentStatus.COMPLETED,
        )
    ).scalar_one()

    metrics = {
        "total_activities": total_completed,
        "self_help_activities": self_help_completed,
        "workshops_attended": workshops_attended,
        "trainings_enrolled": trainings_enrolled,
        "trainings_completed": trainings_completed,
    }
    sp = db.get(StudentProfile, student_id)
    ts = now_iso()
    earned_date = ts[:10]
    for ach in active_achievements:
        if ach.id in earned_ids:
            continue
        current_val = metrics.get(ach.trigger_type, 0)
        if current_val >= ach.trigger_value:
            earned_ids.add(ach.id)
            db.add(StudentAchievement(
                student_id=student_id,
                achievement_id=ach.id,
                earned_at=earned_date,
                created_at=ts,
                updated_at=ts,
            ))
            if sp and sp.user_id:
                notify_achievement_unlocked(
                    db,
                    sp.user_id,
                    ach.title,
                    ach.description,
                    achievement_id=ach.id,
                )
