"""
Analytics endpoints – database-backed aggregate stats for admin dashboard.
Uses SQL aggregations, supports date-range filtering, and NEVER exposes clinical notes or PII.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_admin
from app.models.activity import ActivityStatus, ActivityType, StudentActivity
from app.models.appointment import Appointment, AppointmentStatus, AppointmentType
from app.models.assessment import Assessment, AssessmentResponse, AssessmentType
from app.models.counselling import CounsellingRequest, RequestStatus
from app.models.mood import MoodEntry
from app.models.training import (
    EnrollmentStatus,
    Training,
    TrainingEnrollment,
    TrainingProgress,
)
from app.models.user import StudentProfile, User, UserRole
from app.models.workshop import (
    RegistrationStatus,
    Workshop,
    WorkshopAttendance,
    WorkshopRegistration,
)

router = APIRouter(prefix="/analytics", tags=["Analytics"])

COLORS = {
    "face-to-face": "#173D35",
    "chat": "#477C70",
    "live": "#5C9B78",
    "workshop": "#E8A44A",
    "training": "#DCECE3",
}

MONTH_ABBR = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _resolve_date_bounds(year: int, date_from: str, date_to: str) -> tuple[str, str]:
    df = date_from.strip()
    dt = date_to.strip()
    for val in (df, dt):
        if val:
            try:
                datetime.strptime(val, "%Y-%m-%d")
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid date format '{val}'. Expected YYYY-MM-DD.")
    if df and dt and df > dt:
        raise HTTPException(status_code=400, detail="date_from cannot be after date_to.")
    if year > 0 and not df and not dt:
        df = f"{year}-01-01"
        dt = f"{year}-12-31"
    return df, dt


def _apply_date_col_filter(q, col, df: str, dt: str, prefix_len: int = 0):
    target = func.substr(col, 1, prefix_len) if prefix_len else col
    if df:
        q = q.where(target >= df)
    if dt:
        q = q.where(target <= dt)
    return q


def _pct_change(current: float, previous: float) -> Optional[float]:
    if previous <= 0:
        return None
    return round(((current - previous) / previous) * 100.0, 1)


def _period_windows(df: str, dt: str) -> tuple[tuple[str, str], tuple[str, str], str]:
    """Return ((curr_from, curr_to), (prev_from, prev_to), label) for trend deltas."""
    if df and dt:
        d1 = datetime.strptime(df, "%Y-%m-%d").date()
        d2 = datetime.strptime(dt, "%Y-%m-%d").date()
        span = (d2 - d1).days + 1
        prev_end = d1 - timedelta(days=1)
        prev_start = prev_end - timedelta(days=span - 1)
        return (df, dt), (prev_start.isoformat(), prev_end.isoformat()), "vs prior period"

    today = datetime.now(timezone.utc).date()
    curr_start = today.replace(day=1)
    # Next month start - 1 day gives full current month bounds
    if curr_start.month == 12:
        next_month = date(curr_start.year + 1, 1, 1)
    else:
        next_month = date(curr_start.year, curr_start.month + 1, 1)
    curr_end = next_month - timedelta(days=1)

    prev_end = curr_start - timedelta(days=1)
    prev_start = prev_end.replace(day=1)
    return (
        (curr_start.isoformat(), curr_end.isoformat()),
        (prev_start.isoformat(), prev_end.isoformat()),
        "vs last month",
    )


@router.get("/", dependencies=[Depends(require_admin)])
def full_analytics(
    year: int = 0,
    date_from: str = "",
    date_to: str = "",
    db: Session = Depends(get_db),
):
    """Full database-driven analytics payload."""
    df, dt = _resolve_date_bounds(year, date_from, date_to)
    return {
        "date_from": df or None,
        "date_to": dt or None,
        "dashboard_stats": _dashboard_stats(db, df, dt),
        "monthly_engagement": _monthly_engagement(db, df, dt),
        "service_utilisation": _service_utilisation(db, df, dt),
        "activity_by_category": _activity_by_category(db, df, dt),
        "weekly_engagement_trend": _weekly_engagement_trend(db, df, dt),
        "workshop_attendance": _workshop_attendance(db, df, dt),
        "training_progress": _training_progress(db, df, dt),
        "wellbeing_domains": _wellbeing_domains(db, df, dt),
        "counselling_metrics": _counselling_metrics(db, df, dt),
        "mood_trend": _mood_trend(db, df, dt),
    }


@router.get("/dashboard-stats", dependencies=[Depends(require_admin)])
def dashboard_stats(
    year: int = 0,
    date_from: str = "",
    date_to: str = "",
    db: Session = Depends(get_db),
):
    df, dt = _resolve_date_bounds(year, date_from, date_to)
    return _dashboard_stats(db, df, dt)


@router.get("/monthly-engagement", dependencies=[Depends(require_admin)])
def monthly_engagement(
    year: int = 0,
    date_from: str = "",
    date_to: str = "",
    db: Session = Depends(get_db),
):
    df, dt = _resolve_date_bounds(year, date_from, date_to)
    return _monthly_engagement(db, df, dt)


@router.get("/service-utilisation", dependencies=[Depends(require_admin)])
def service_utilisation(
    year: int = 0,
    date_from: str = "",
    date_to: str = "",
    db: Session = Depends(get_db),
):
    df, dt = _resolve_date_bounds(year, date_from, date_to)
    return _service_utilisation(db, df, dt)


@router.get("/workshop-attendance", dependencies=[Depends(require_admin)])
def workshop_attendance(
    year: int = 0,
    date_from: str = "",
    date_to: str = "",
    db: Session = Depends(get_db),
):
    df, dt = _resolve_date_bounds(year, date_from, date_to)
    return _workshop_attendance(db, df, dt)


@router.get("/training-progress", dependencies=[Depends(require_admin)])
def training_progress(
    year: int = 0,
    date_from: str = "",
    date_to: str = "",
    db: Session = Depends(get_db),
):
    df, dt = _resolve_date_bounds(year, date_from, date_to)
    return _training_progress(db, df, dt)


@router.get("/wellbeing-domains", dependencies=[Depends(require_admin)])
def wellbeing_domains(
    year: int = 0,
    date_from: str = "",
    date_to: str = "",
    db: Session = Depends(get_db),
):
    df, dt = _resolve_date_bounds(year, date_from, date_to)
    return _wellbeing_domains(db, df, dt)


# ---------------------------------------------------------------------------
# Internal SQL-aggregated functions
# ---------------------------------------------------------------------------
def _dashboard_stats(db: Session, df: str = "", dt: str = "") -> dict:
    total_students = db.execute(
        select(func.count()).where(User.role == UserRole.STUDENT)
    ).scalar_one()
    active_students = db.execute(
        select(func.count()).where(User.role == UserRole.STUDENT, User.is_active == True)
    ).scalar_one()
    total_counsellors = db.execute(
        select(func.count()).where(User.role == UserRole.COUNSELLOR, User.is_active == True)
    ).scalar_one()

    # Appointments & counselling counts (filtered by appointment_date when date range provided)
    apt_q = _apply_date_col_filter(select(Appointment), Appointment.appointment_date, df, dt)
    total_sessions = db.execute(
        select(func.count()).select_from(
            apt_q.where(Appointment.status == AppointmentStatus.COMPLETED).subquery()
        )
    ).scalar_one()
    active_sessions = db.execute(
        select(func.count()).select_from(
            apt_q.where(Appointment.status == AppointmentStatus.CONFIRMED).subquery()
        )
    ).scalar_one()
    pending_appointments = db.execute(
        select(func.count()).select_from(
            apt_q.where(Appointment.status == AppointmentStatus.PENDING).subquery()
        )
    ).scalar_one()
    pending_counselling_reqs = db.execute(
        _apply_date_col_filter(
            select(func.count()).where(CounsellingRequest.status == RequestStatus.PENDING),
            CounsellingRequest.created_at,
            df,
            dt,
            prefix_len=10,
        )
    ).scalar_one()
    pending_requests = pending_appointments + pending_counselling_reqs
    cancelled_appointments = db.execute(
        select(func.count()).select_from(
            apt_q.where(Appointment.status == AppointmentStatus.CANCELLED).subquery()
        )
    ).scalar_one()

    req_q = _apply_date_col_filter(
        select(func.count()).select_from(CounsellingRequest),
        CounsellingRequest.created_at,
        df,
        dt,
        prefix_len=10,
    )
    total_counselling_requests = db.execute(req_q).scalar_one()

    # Activities
    act_q = _apply_date_col_filter(select(StudentActivity), StudentActivity.activity_date, df, dt)
    total_activities = db.execute(
        select(func.count()).select_from(act_q.subquery())
    ).scalar_one()
    completed_activities = db.execute(
        select(func.count()).select_from(
            act_q.where(StudentActivity.status == ActivityStatus.COMPLETED).subquery()
        )
    ).scalar_one()
    activity_participation = db.execute(
        _apply_date_col_filter(
            select(func.count(func.distinct(StudentActivity.student_id))),
            StudentActivity.activity_date,
            df,
            dt,
        )
    ).scalar_one()

    # Workshops
    ws_q = _apply_date_col_filter(
        select(func.count()).where(Workshop.is_active == True),
        Workshop.workshop_date,
        df,
        dt,
    )
    total_workshops = db.execute(ws_q).scalar_one()

    ws_reg_q = _apply_date_col_filter(
        select(WorkshopRegistration).where(
            WorkshopRegistration.status != RegistrationStatus.CANCELLED
        ),
        WorkshopRegistration.registered_at,
        df,
        dt,
        prefix_len=10,
    )
    workshop_registrations = db.execute(
        select(func.count()).select_from(ws_reg_q.subquery())
    ).scalar_one()
    workshop_participants = db.execute(
        _apply_date_col_filter(
            select(func.count(func.distinct(WorkshopRegistration.student_id))).where(
                WorkshopRegistration.status != RegistrationStatus.CANCELLED
            ),
            WorkshopRegistration.registered_at,
            df,
            dt,
            prefix_len=10,
        )
    ).scalar_one()

    ws_att_table = db.execute(
        _apply_date_col_filter(
            select(func.count()).where(WorkshopAttendance.attended == True),
            WorkshopAttendance.marked_at,
            df,
            dt,
            prefix_len=10,
        )
    ).scalar_one()
    ws_att_reg = db.execute(
        _apply_date_col_filter(
            select(func.count()).where(WorkshopRegistration.status == RegistrationStatus.ATTENDED),
            WorkshopRegistration.registered_at,
            df,
            dt,
            prefix_len=10,
        )
    ).scalar_one()
    workshop_attendance_count = max(ws_att_table, ws_att_reg)
    workshop_participation_rate = (
        round((workshop_attendance_count / workshop_registrations) * 100.0, 1)
        if workshop_registrations > 0
        else 0.0
    )

    # Trainings
    total_trainings = db.execute(
        select(func.count()).where(Training.is_active == True)
    ).scalar_one()
    tr_enroll_q = _apply_date_col_filter(
        select(TrainingEnrollment).where(TrainingEnrollment.status != EnrollmentStatus.DROPPED),
        TrainingEnrollment.enrolled_date,
        df,
        dt,
    )
    training_enrollments = db.execute(
        select(func.count()).select_from(tr_enroll_q.subquery())
    ).scalar_one()
    completed_trainings = db.execute(
        select(func.count()).select_from(
            tr_enroll_q.where(TrainingEnrollment.status == EnrollmentStatus.COMPLETED).subquery()
        )
    ).scalar_one()

    avg_prog_row = db.execute(
        select(
            func.avg(
                case(
                    (TrainingProgress.total_modules > 0, (TrainingProgress.completed_modules * 100.0) / TrainingProgress.total_modules),
                    else_=0.0,
                )
            )
        )
    ).scalar_one()
    avg_training_progress = round(float(avg_prog_row or 0.0), 1)

    # Wellbeing & Mood
    wb_q = _apply_date_col_filter(
        select(func.avg(StudentProfile.wellbeing_score)).where(
            StudentProfile.wellbeing_score.isnot(None)
        ),
        StudentProfile.updated_at,
        df,
        dt,
        prefix_len=10,
    )
    avg_wb = db.execute(wb_q).scalar_one()

    mood_stats = db.execute(
        _apply_date_col_filter(
            select(func.count(), func.avg(MoodEntry.mood_level)),
            MoodEntry.entry_date,
            df,
            dt,
        )
    ).one()
    mood_entries_count = mood_stats[0] or 0
    avg_mood_score = round(float(mood_stats[1]), 2) if mood_stats[1] is not None else None

    assessment_submissions_count = db.execute(
        _apply_date_col_filter(
            select(func.count()).select_from(AssessmentResponse),
            AssessmentResponse.completed_at,
            df,
            dt,
            prefix_len=10,
        )
    ).scalar_one()

    if avg_wb is None and (df or dt) and avg_mood_score is not None:
        avg_wb = (avg_mood_score / 5.0) * 100.0
    avg_wb = float(avg_wb or 0.0)

    # Period-over-period dynamic trend deltas
    (c_from, c_to), (p_from, p_to), label = _period_windows(df, dt)

    curr_students = db.execute(
        select(func.count()).where(
            User.role == UserRole.STUDENT,
            func.substr(User.created_at, 1, 10) >= c_from,
            func.substr(User.created_at, 1, 10) <= c_to,
        )
    ).scalar_one()
    prev_students = db.execute(
        select(func.count()).where(
            User.role == UserRole.STUDENT,
            func.substr(User.created_at, 1, 10) >= p_from,
            func.substr(User.created_at, 1, 10) <= p_to,
        )
    ).scalar_one()

    curr_sessions = db.execute(
        select(func.count()).where(
            Appointment.status == AppointmentStatus.COMPLETED,
            Appointment.appointment_date >= c_from,
            Appointment.appointment_date <= c_to,
        )
    ).scalar_one()
    prev_sessions = db.execute(
        select(func.count()).where(
            Appointment.status == AppointmentStatus.COMPLETED,
            Appointment.appointment_date >= p_from,
            Appointment.appointment_date <= p_to,
        )
    ).scalar_one()

    curr_ws_parts = db.execute(
        select(func.count(func.distinct(WorkshopRegistration.student_id))).where(
            WorkshopRegistration.status != RegistrationStatus.CANCELLED,
            func.substr(WorkshopRegistration.registered_at, 1, 10) >= c_from,
            func.substr(WorkshopRegistration.registered_at, 1, 10) <= c_to,
        )
    ).scalar_one()
    prev_ws_parts = db.execute(
        select(func.count(func.distinct(WorkshopRegistration.student_id))).where(
            WorkshopRegistration.status != RegistrationStatus.CANCELLED,
            func.substr(WorkshopRegistration.registered_at, 1, 10) >= p_from,
            func.substr(WorkshopRegistration.registered_at, 1, 10) <= p_to,
        )
    ).scalar_one()

    curr_mood = db.execute(
        select(func.avg(MoodEntry.mood_level)).where(
            MoodEntry.entry_date >= c_from,
            MoodEntry.entry_date <= c_to,
        )
    ).scalar_one()
    prev_mood = db.execute(
        select(func.avg(MoodEntry.mood_level)).where(
            MoodEntry.entry_date >= p_from,
            MoodEntry.entry_date <= p_to,
        )
    ).scalar_one()
    curr_mood_pct = round(float(curr_mood) / 5.0 * 100.0, 1) if curr_mood is not None else 0.0
    prev_mood_pct = round(float(prev_mood) / 5.0 * 100.0, 1) if prev_mood is not None else 0.0

    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_counsellors": total_counsellors,
        "total_sessions": total_sessions,
        "active_sessions": active_sessions,
        "total_counselling_requests": total_counselling_requests,
        "cancelled_appointments": cancelled_appointments,
        "activity_participation": activity_participation,
        "total_activities": total_activities,
        "completed_activities": completed_activities,
        "total_workshops": total_workshops,
        "workshop_participants": workshop_participants,
        "workshop_registrations": workshop_registrations,
        "workshop_attendance_count": workshop_attendance_count,
        "workshop_participation_rate": workshop_participation_rate,
        "total_trainings": total_trainings,
        "training_enrollments": training_enrollments,
        "completed_trainings": completed_trainings,
        "avg_training_progress": avg_training_progress,
        "pending_requests": pending_requests,
        "avg_wellbeing_score": round(float(avg_wb), 1),
        "mood_entries_count": mood_entries_count,
        "avg_mood_score": avg_mood_score,
        "assessment_submissions_count": assessment_submissions_count,
        "trends": {
            "students": {
                "value": _pct_change(curr_students, prev_students),
                "label": label,
                "current": curr_students,
                "previous": prev_students,
            },
            "sessions": {
                "value": _pct_change(curr_sessions, prev_sessions),
                "label": label,
                "current": curr_sessions,
                "previous": prev_sessions,
            },
            "workshops": {
                "value": _pct_change(curr_ws_parts, prev_ws_parts),
                "label": label,
                "current": curr_ws_parts,
                "previous": prev_ws_parts,
            },
            "wellbeing": {
                "value": _pct_change(curr_mood_pct, prev_mood_pct),
                "label": label,
                "current": curr_mood_pct,
                "previous": prev_mood_pct,
            },
        },
    }


def _monthly_engagement(db: Session, df: str = "", dt: str = "") -> list:
    """SQL-aggregated monthly engagement counts by service type (no double-counting)."""
    result: dict[str, dict] = {
        m: {"month": m, "sessions": 0, "workshops": 0, "trainings": 0, "selfHelp": 0, "assessments": 0}
        for m in MONTH_ABBR[1:]
    }

    def _add_month_counts(col, base_q, key: str, prefix_len: int = 0):
        month_expr = func.substr(col, 6, 2)
        q = _apply_date_col_filter(base_q, col, df, dt, prefix_len=prefix_len).add_columns(
            month_expr.label("mm"), func.count().label("cnt")
        ).group_by(month_expr)
        for row in db.execute(q).all():
            try:
                idx = int(row.mm)
                if 1 <= idx <= 12:
                    result[MONTH_ABBR[idx]][key] += int(row.cnt)
            except (TypeError, ValueError):
                pass

    _add_month_counts(
        Appointment.appointment_date,
        select().select_from(Appointment).where(Appointment.status == AppointmentStatus.COMPLETED),
        "sessions",
    )
    _add_month_counts(
        WorkshopRegistration.registered_at,
        select().select_from(WorkshopRegistration).where(
            WorkshopRegistration.status != RegistrationStatus.CANCELLED
        ),
        "workshops",
        prefix_len=10,
    )
    _add_month_counts(
        TrainingEnrollment.enrolled_date,
        select().select_from(TrainingEnrollment).where(
            TrainingEnrollment.status != EnrollmentStatus.DROPPED
        ),
        "trainings",
    )
    _add_month_counts(
        StudentActivity.activity_date,
        select().select_from(StudentActivity).where(
            StudentActivity.activity_type == ActivityType.SELF_HELP
        ),
        "selfHelp",
    )
    _add_month_counts(
        AssessmentResponse.completed_at,
        select().select_from(AssessmentResponse),
        "assessments",
        prefix_len=10,
    )

    return list(result.values())


def _service_utilisation(db: Session, df: str = "", dt: str = "") -> list:
    apt_rows = db.execute(
        _apply_date_col_filter(
            select(Appointment.appointment_type, func.count()).where(
                Appointment.status == AppointmentStatus.COMPLETED
            ),
            Appointment.appointment_date,
            df,
            dt,
        ).group_by(Appointment.appointment_type)
    ).all()
    apt_counts = {row[0]: int(row[1]) for row in apt_rows}

    face_count = apt_counts.get(AppointmentType.FACE_TO_FACE, 0)
    chat_count = apt_counts.get(AppointmentType.CHAT, 0)
    live_count = apt_counts.get(AppointmentType.LIVE, 0)

    ws_count = db.execute(
        _apply_date_col_filter(
            select(func.count()).where(WorkshopRegistration.status != RegistrationStatus.CANCELLED),
            WorkshopRegistration.registered_at,
            df,
            dt,
            prefix_len=10,
        )
    ).scalar_one()
    tr_count = db.execute(
        _apply_date_col_filter(
            select(func.count()).where(TrainingEnrollment.status != EnrollmentStatus.DROPPED),
            TrainingEnrollment.enrolled_date,
            df,
            dt,
        )
    ).scalar_one()

    raw_total = face_count + chat_count + live_count + ws_count + tr_count
    if raw_total == 0:
        return []

    return [
        {"name": "Face-to-Face Counselling", "value": round(face_count / raw_total * 100, 1), "color": COLORS["face-to-face"], "count": face_count},
        {"name": "Chat Counselling",          "value": round(chat_count / raw_total * 100, 1), "color": COLORS["chat"],         "count": chat_count},
        {"name": "24×7 Live Support",          "value": round(live_count / raw_total * 100, 1), "color": COLORS["live"],         "count": live_count},
        {"name": "Workshops",                  "value": round(ws_count / raw_total * 100, 1),   "color": COLORS["workshop"],     "count": ws_count},
        {"name": "Trainings",                  "value": round(tr_count / raw_total * 100, 1),   "color": COLORS["training"],     "count": tr_count},
    ]


def _activity_by_category(db: Session, df: str = "", dt: str = "") -> list:
    q = _apply_date_col_filter(
        select(
            func.coalesce(StudentActivity.category, "Other").label("category"),
            func.count().label("count"),
            func.sum(case((StudentActivity.status == ActivityStatus.COMPLETED, 1), else_=0)).label("completed"),
            func.sum(case((StudentActivity.status == ActivityStatus.PENDING, 1), else_=0)).label("pending"),
        ),
        StudentActivity.activity_date,
        df,
        dt,
    ).group_by(func.coalesce(StudentActivity.category, "Other"))

    rows = db.execute(q).all()
    return [
        {
            "category": r.category,
            "count": int(r.count or 0),
            "completed": int(r.completed or 0),
            "pending": int(r.pending or 0),
        }
        for r in rows
    ]


def _weekly_engagement_trend(db: Session, df: str = "", dt: str = "") -> list:
    rows = db.execute(
        _apply_date_col_filter(
            select(StudentActivity.activity_date, StudentActivity.student_id).order_by(
                StudentActivity.activity_date
            ),
            StudentActivity.activity_date,
            df,
            dt,
        )
    ).all()
    weeks: dict[str, set] = defaultdict(set)
    week_counts: dict[str, int] = defaultdict(int)
    for row in rows:
        try:
            d = datetime.strptime(row.activity_date, "%Y-%m-%d")
            iso = d.isocalendar()
            wk = f"W{iso[1]} {str(iso[0])[-2:]}"
        except Exception:
            wk = "Unknown"
        weeks[wk].add(row.student_id)
        week_counts[wk] += 1
    return [
        {"week": k, "students": len(weeks[k]), "activities": week_counts[k]}
        for k in list(weeks.keys())[-8:]
    ]


def _workshop_attendance(db: Session, df: str = "", dt: str = "") -> list:
    workshops = db.execute(
        _apply_date_col_filter(
            select(Workshop).where(Workshop.is_active == True).order_by(Workshop.workshop_date.desc()),
            Workshop.workshop_date,
            df,
            dt,
        )
    ).scalars().all()

    result = []
    for w in workshops:
        reg_count = db.execute(
            select(func.count()).where(
                WorkshopRegistration.workshop_id == w.id,
                WorkshopRegistration.status != RegistrationStatus.CANCELLED,
            )
        ).scalar_one()
        att_table = db.execute(
            select(func.count()).where(
                WorkshopAttendance.workshop_id == w.id,
                WorkshopAttendance.attended == True,
            )
        ).scalar_one()
        att_reg = db.execute(
            select(func.count()).where(
                WorkshopRegistration.workshop_id == w.id,
                WorkshopRegistration.status == RegistrationStatus.ATTENDED,
            )
        ).scalar_one()
        attended = max(att_table, att_reg)
        effective_registered = max(reg_count, w.registered_count or 0)
        rate = round((attended / effective_registered) * 100.0, 1) if effective_registered > 0 else 0.0
        result.append({
            "workshop": w.title[:40],
            "capacity": w.capacity,
            "registered": effective_registered,
            "attended": attended,
            "participation_rate": rate,
        })
    return result


def _training_progress(db: Session, df: str = "", dt: str = "") -> list:
    trainings = db.execute(select(Training).where(Training.is_active == True)).scalars().all()
    result = []
    for t in trainings:
        enroll_rows = db.execute(
            _apply_date_col_filter(
                select(TrainingEnrollment.status, func.count()).where(
                    TrainingEnrollment.training_id == t.id,
                    TrainingEnrollment.status != EnrollmentStatus.DROPPED,
                ),
                TrainingEnrollment.enrolled_date,
                df,
                dt,
            ).group_by(TrainingEnrollment.status)
        ).all()
        counts_by_status = {row[0]: int(row[1]) for row in enroll_rows}
        enrolled = sum(counts_by_status.values())
        completed = counts_by_status.get(EnrollmentStatus.COMPLETED, 0)
        in_progress = counts_by_status.get(EnrollmentStatus.IN_PROGRESS, 0)
        not_started = counts_by_status.get(EnrollmentStatus.ENROLLED, 0)

        avg_prog = db.execute(
            select(
                func.avg(
                    case(
                        (TrainingProgress.total_modules > 0, (TrainingProgress.completed_modules * 100.0) / TrainingProgress.total_modules),
                        else_=0.0,
                    )
                )
            ).where(TrainingProgress.training_id == t.id)
        ).scalar_one()

        result.append({
            "training": t.title[:40],
            "enrolled": enrolled,
            "inProgress": in_progress,
            "completed": completed,
            "notStarted": not_started,
            "avgProgress": round(float(avg_prog or 0.0), 1),
        })
    return result


def _wellbeing_domains(db: Session, df: str = "", dt: str = "") -> list:
    """
    Compute aggregate wellbeing metrics ONLY from stored assessment responses,
    mood entries, wellbeing scores, and activity completions.
    Never invents domains or clinical diagnoses.
    """
    domains: list[dict] = []

    # 1. Assessment domains grouped by actual AssessmentType present in responses
    ass_rows = db.execute(
        _apply_date_col_filter(
            select(
                Assessment.assessment_type,
                func.count(AssessmentResponse.id).label("cnt"),
                func.avg(
                    case(
                        (AssessmentResponse.max_score > 0, (AssessmentResponse.score / AssessmentResponse.max_score) * 100.0),
                        else_=0.0,
                    )
                ).label("avg_pct"),
            ).join(Assessment, AssessmentResponse.assessment_id == Assessment.id),
            AssessmentResponse.completed_at,
            df,
            dt,
            prefix_len=10,
        ).group_by(Assessment.assessment_type)
    ).all()

    label_map = {
        AssessmentType.PHQ9: ("Mood Balance (PHQ-9)", True),       # inverse severity -> wellbeing
        AssessmentType.GAD7: ("Anxiety Mgmt (GAD-7)", True),       # inverse severity -> wellbeing
        AssessmentType.STRESS: ("Stress Coping", True),            # inverse severity -> wellbeing
        AssessmentType.WELLBEING: ("General Wellbeing", False),    # direct positive score
        AssessmentType.CUSTOM: ("Wellbeing Check", False),
    }

    for row in ass_rows:
        cnt = int(row.cnt or 0)
        if cnt <= 0:
            continue
        metric_name, invert = label_map.get(row.assessment_type, (row.assessment_type.value.title(), False))
        raw_pct = float(row.avg_pct or 0.0)
        wellbeing_val = round(max(0.0, min(100.0, (100.0 - raw_pct) if invert else raw_pct)), 1)
        domains.append({"metric": metric_name, "value": wellbeing_val, "sample_count": cnt})

    # 2. Daily Mood Tracker aggregate (1–5 scaled to 0–100)
    mood_row = db.execute(
        _apply_date_col_filter(
            select(func.count(MoodEntry.id), func.avg(MoodEntry.mood_level)),
            MoodEntry.entry_date,
            df,
            dt,
        )
    ).one()
    if (mood_row[0] or 0) > 0 and mood_row[1] is not None:
        domains.append({
            "metric": "Daily Mood Index",
            "value": round(float(mood_row[1]) / 5.0 * 100.0, 1),
            "sample_count": int(mood_row[0]),
        })

    # 3. Student Wellbeing Score aggregate (respects date filter via updated_at)
    wb_row = db.execute(
        _apply_date_col_filter(
            select(func.count(StudentProfile.id), func.avg(StudentProfile.wellbeing_score)).where(
                StudentProfile.wellbeing_score.isnot(None)
            ),
            StudentProfile.updated_at,
            df,
            dt,
            prefix_len=10,
        )
    ).one()
    if (wb_row[0] or 0) > 0 and wb_row[1] is not None:
        domains.append({
            "metric": "Overall Wellbeing",
            "value": round(float(wb_row[1]), 1),
            "sample_count": int(wb_row[0]),
        })

    # 4. Self-Help / Activity Engagement completion rate
    act_row = db.execute(
        _apply_date_col_filter(
            select(
                func.count(StudentActivity.id),
                func.sum(case((StudentActivity.status == ActivityStatus.COMPLETED, 1), else_=0)),
            ),
            StudentActivity.activity_date,
            df,
            dt,
        )
    ).one()
    total_acts = int(act_row[0] or 0)
    if total_acts > 0:
        completed_acts = int(act_row[1] or 0)
        domains.append({
            "metric": "Activity Completion",
            "value": round((completed_acts / total_acts) * 100.0, 1),
            "sample_count": total_acts,
        })

    return domains


def _counselling_metrics(db: Session, df: str = "", dt: str = "") -> dict:
    total_requests = db.execute(
        _apply_date_col_filter(
            select(func.count()).select_from(CounsellingRequest),
            CounsellingRequest.created_at,
            df,
            dt,
            prefix_len=10,
        )
    ).scalar_one()

    status_rows = db.execute(
        _apply_date_col_filter(
            select(Appointment.status, func.count()),
            Appointment.appointment_date,
            df,
            dt,
        ).group_by(Appointment.status)
    ).all()
    by_status = {row[0]: int(row[1]) for row in status_rows}

    monthly: dict[str, dict] = {
        m: {"month": m, "completed": 0, "confirmed": 0, "cancelled": 0}
        for m in MONTH_ABBR[1:]
    }
    mm_expr = func.substr(Appointment.appointment_date, 6, 2)
    m_rows = db.execute(
        _apply_date_col_filter(
            select(
                mm_expr.label("mm"),
                func.sum(case((Appointment.status == AppointmentStatus.COMPLETED, 1), else_=0)).label("completed"),
                func.sum(case((Appointment.status == AppointmentStatus.CONFIRMED, 1), else_=0)).label("confirmed"),
                func.sum(case((Appointment.status == AppointmentStatus.CANCELLED, 1), else_=0)).label("cancelled"),
            ),
            Appointment.appointment_date,
            df,
            dt,
        ).group_by(mm_expr)
    ).all()
    for row in m_rows:
        try:
            idx = int(row.mm)
            if 1 <= idx <= 12:
                m = MONTH_ABBR[idx]
                monthly[m]["completed"] += int(row.completed or 0)
                monthly[m]["confirmed"] += int(row.confirmed or 0)
                monthly[m]["cancelled"] += int(row.cancelled or 0)
        except (TypeError, ValueError):
            pass

    return {
        "total_requests": total_requests,
        "pending_appointments": by_status.get(AppointmentStatus.PENDING, 0),
        "confirmed_appointments": by_status.get(AppointmentStatus.CONFIRMED, 0),
        "completed_sessions": by_status.get(AppointmentStatus.COMPLETED, 0),
        "cancelled_appointments": by_status.get(AppointmentStatus.CANCELLED, 0),
        "monthly_trend": list(monthly.values()),
    }


def _mood_trend(db: Session, df: str = "", dt: str = "") -> list:
    rows = db.execute(
        _apply_date_col_filter(
            select(
                MoodEntry.entry_date,
                func.avg(MoodEntry.mood_level).label("avg_mood"),
                func.count(MoodEntry.id).label("entries"),
            ),
            MoodEntry.entry_date,
            df,
            dt,
        )
        .group_by(MoodEntry.entry_date)
        .order_by(MoodEntry.entry_date)
    ).all()
    return [
        {
            "date": r.entry_date,
            "avg_mood": round(float(r.avg_mood), 2),
            "entries": int(r.entries),
        }
        for r in rows[-30:]
    ]
