"""
Wellbeing assessment endpoints – PHQ-9, GAD-7, and wellbeing assessments.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_student
from app.models.user import User
from app.models.assessment import Assessment, AssessmentResponse, AssessmentType
from app.models.activity import StudentActivity, ActivityType, ActivityStatus
from app.schemas.assessment import SubmitAssessmentRequest
from app.utils.helpers import now_iso

router = APIRouter(prefix="/assessments", tags=["Assessments"])


def _interpret_phq9(score: float) -> str:
    if score <= 4: return "Minimal depression"
    if score <= 9: return "Mild depression"
    if score <= 14: return "Moderate depression"
    if score <= 19: return "Moderately severe depression"
    return "Severe depression"


def _interpret_gad7(score: float) -> str:
    if score <= 4: return "Minimal anxiety"
    if score <= 9: return "Mild anxiety"
    if score <= 14: return "Moderate anxiety"
    return "Severe anxiety"


def _interpret_wellbeing(score: float, max_score: float) -> str:
    pct = (score / max_score) * 100
    if pct >= 80: return "High wellbeing"
    if pct >= 60: return "Moderate wellbeing"
    if pct >= 40: return "Below average wellbeing"
    return "Low wellbeing – consider speaking with a counsellor"


def _interpret(assessment: Assessment, score: float) -> str:
    atype = assessment.assessment_type
    max_score = len(assessment.questions) * 3
    if atype == AssessmentType.PHQ9:
        return _interpret_phq9(score)
    if atype == AssessmentType.GAD7:
        return _interpret_gad7(score)
    return _interpret_wellbeing(score, max_score)


def _fmt_assessment(a: Assessment) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "description": a.description,
        "type": a.assessment_type.value,
        "estimated_minutes": a.estimated_minutes,
        "questions": [
            {"id": q.id, "text": q.text, "options": q.options or []}
            for q in a.questions
        ],
    }


def _fmt_result(r: AssessmentResponse) -> dict:
    return {
        "id": r.id,
        "assessment_id": r.assessment_id,
        "student_id": r.student_id,
        "score": r.score,
        "max_score": r.max_score,
        "interpretation": r.interpretation,
        "completed_at": r.completed_at,
        "answers": r.answers,
    }


@router.get("/")
def list_assessments(db: Session = Depends(get_db)):
    items = db.execute(
        select(Assessment).where(Assessment.is_active == True)
    ).scalars().all()
    return [_fmt_assessment(a) for a in items]


@router.get("/{assessment_id}")
def get_assessment(assessment_id: int, db: Session = Depends(get_db)):
    a = db.get(Assessment, assessment_id)
    if not a or not a.is_active:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    return _fmt_assessment(a)


@router.post("/{assessment_id}/submit", status_code=status.HTTP_201_CREATED)
def submit_assessment(
    assessment_id: int,
    payload: SubmitAssessmentRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    a = db.get(Assessment, assessment_id)
    if not a or not a.is_active:
        raise HTTPException(status_code=404, detail="Assessment not found.")

    # Calculate score
    score = sum(item.value for item in payload.answers)
    max_score = len(a.questions) * max(
        (opt["value"] for q in a.questions for opt in (q.options or [])), default=3
    )
    interpretation = _interpret(a, score)
    ts = now_iso()

    result = AssessmentResponse(
        assessment_id=assessment_id,
        student_id=sp.id,
        score=score,
        max_score=max_score,
        interpretation=interpretation,
        completed_at=ts,
        answers=[{"question_id": a.question_id, "value": a.value} for a in payload.answers],
        created_at=ts, updated_at=ts,
    )
    db.add(result)

    # Activity record
    points = 10 if a.assessment_type in (AssessmentType.PHQ9, AssessmentType.GAD7) else 5
    activity = StudentActivity(
        student_id=sp.id,
        title=f"{a.title}",
        description=f"Completed {a.assessment_type.value.upper()} assessment",
        activity_type=ActivityType.ASSESSMENT,
        category="Assessment",
        status=ActivityStatus.COMPLETED,
        activity_date=ts[:10],
        duration_minutes=a.estimated_minutes,
        points_earned=points,
        related_id=str(assessment_id),
        is_self_reported=True,
        created_at=ts, updated_at=ts,
    )
    db.add(activity)
    db.commit()
    db.refresh(result)
    return _fmt_result(result)


@router.get("/results/my")
def my_results(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        return []
    results = db.execute(
        select(AssessmentResponse)
        .where(AssessmentResponse.student_id == sp.id)
        .order_by(AssessmentResponse.completed_at.desc())
    ).scalars().all()
    return [_fmt_result(r) for r in results]
