"""
Mood tracking endpoints.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_student
from app.models.user import User
from app.models.mood import MoodEntry
from app.models.activity import StudentActivity, ActivityType, ActivityStatus
from app.schemas.mood import CreateMoodEntryRequest
from app.utils.helpers import now_iso, csv_to_list

router = APIRouter(prefix="/mood", tags=["Mood Tracking"])

MOOD_LABELS = {1: "Very Low", 2: "Low", 3: "Okay", 4: "Good", 5: "Excellent"}


def _fmt(entry: MoodEntry) -> dict:
    return {
        "id": entry.id,
        "student_id": entry.student_id,
        "date": entry.entry_date,
        "mood": entry.mood_level,
        "label": entry.mood_label,
        "notes": entry.notes,
        "factors": csv_to_list(entry.factors),
    }


@router.get("/")
def get_mood_entries(
    days: int = 30,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        return []

    entries = db.execute(
        select(MoodEntry)
        .where(MoodEntry.student_id == sp.id)
        .order_by(MoodEntry.entry_date.desc())
        .limit(days)
    ).scalars().all()

    # Reverse to chronological for trend charts
    return [_fmt(e) for e in reversed(entries)]


@router.post("/", status_code=status.HTTP_201_CREATED)
def log_mood(
    payload: CreateMoodEntryRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    # Prevent duplicate entry for the same date
    existing = db.execute(
        select(MoodEntry).where(
            MoodEntry.student_id == sp.id,
            MoodEntry.entry_date == payload.date,
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Mood already logged for this date.")

    label = MOOD_LABELS[payload.mood]
    factors_str = ",".join(payload.factors) if payload.factors else None

    entry = MoodEntry(
        student_id=sp.id,
        entry_date=payload.date,
        mood_level=payload.mood,
        mood_label=label,
        notes=payload.notes,
        factors=factors_str,
        created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(entry)

    # Create activity record
    activity = StudentActivity(
        student_id=sp.id,
        title="Mood Check-in",
        description=f"Logged mood: {label}",
        activity_type=ActivityType.ASSESSMENT,
        category="Assessment",
        status=ActivityStatus.COMPLETED,
        activity_date=payload.date,
        duration_minutes=2,
        points_earned=5,
        is_self_reported=True,
        created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(activity)
    db.commit()
    db.refresh(entry)
    return _fmt(entry)


@router.get("/trend")
def mood_trend(
    days: int = 17,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        return []
    entries = db.execute(
        select(MoodEntry)
        .where(MoodEntry.student_id == sp.id)
        .order_by(MoodEntry.entry_date.desc())
        .limit(days)
    ).scalars().all()
    return [{"date": e.entry_date, "mood": e.mood_level, "label": e.mood_label} for e in reversed(entries)]


@router.delete("/{entry_id}")
def delete_mood_entry(
    entry_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    entry = db.get(MoodEntry, entry_id)
    if not entry or entry.student_id != sp.id:
        raise HTTPException(status_code=404, detail="Entry not found.")
    db.delete(entry)
    db.commit()
    return {"message": "Mood entry deleted."}
