"""
Counsellor availability management, dynamic slot generation, timezone conversion,
and concurrency-safe booking validation.
"""
from __future__ import annotations

import threading
from contextlib import contextmanager
from datetime import date, datetime, time, timedelta, timezone
from typing import Dict, List, Optional, Tuple

from dateutil import tz
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.appointment import Appointment, AppointmentStatus, AppointmentType
from app.models.availability import (
    AvailabilityPeriod,
    CounsellorAvailability,
    CounsellorUnavailableDate,
)
from app.models.user import AvailabilityStatus, CounsellorProfile
from app.schemas.availability import (
    TogglePeriodRequest,
    WeeklyAvailabilityUpdateRequest,
)
from app.utils.helpers import now_iso

WEEKDAY_NAMES = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]

PERIOD_ORDER = [
    AvailabilityPeriod.MORNING,
    AvailabilityPeriod.AFTERNOON,
    AvailabilityPeriod.EVENING,
]

DEFAULT_PERIOD_CONFIG: Dict[str, Tuple[str, str, bool]] = {
    "morning": ("09:00", "12:00", True),
    "afternoon": ("13:00", "17:00", True),
    "evening": ("17:00", "19:00", False),
}

APPOINTMENT_DURATION_MAP: Dict[AppointmentType, int] = {
    AppointmentType.FACE_TO_FACE: 50,
    AppointmentType.CHAT: 40,
    AppointmentType.LIVE: 30,
}

# In-process lock registry keyed by counsellor_id for SQLite multi-thread safety
_LOCK_REGISTRY_GUARD = threading.Lock()
_COUNSELLOR_LOCKS: Dict[int, threading.Lock] = {}


def _get_process_lock(counsellor_id: int) -> threading.Lock:
    with _LOCK_REGISTRY_GUARD:
        lock = _COUNSELLOR_LOCKS.get(counsellor_id)
        if lock is None:
            lock = threading.Lock()
            _COUNSELLOR_LOCKS[counsellor_id] = lock
        return lock


@contextmanager
def counsellor_booking_guard(db: Session, counsellor_id: int):
    """
    Serialize concurrent bookings for the same counsellor.
    Uses an in-process lock (for SQLite / test threads) plus row-level
    SELECT ... FOR UPDATE on engines that support it (MySQL / PostgreSQL).
    """
    proc_lock = _get_process_lock(counsellor_id)
    proc_lock.acquire()
    try:
        dialect = db.bind.dialect.name if db.bind is not None else ""
        if dialect != "sqlite":
            db.execute(
                select(CounsellorProfile)
                .where(CounsellorProfile.id == counsellor_id)
                .with_for_update()
            ).scalar_one_or_none()
        yield
    finally:
        proc_lock.release()


def validate_timezone_name(tz_name: str) -> object:
    cleaned = (tz_name or "UTC").strip()
    if cleaned.upper() == "UTC":
        return timezone.utc
    zone = tz.gettz(cleaned)
    if zone is None:
        raise HTTPException(status_code=400, detail=f"Invalid timezone: '{tz_name}'.")
    return zone


def parse_hhmm_minutes(hhmm: str) -> int:
    try:
        parts = hhmm.strip().split(":")
        if len(parts) != 2:
            raise ValueError
        hh, mm = int(parts[0]), int(parts[1])
        if not (0 <= hh <= 23 and 0 <= mm <= 59):
            raise ValueError
        return hh * 60 + mm
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid time format '{hhmm}'. Expected HH:MM.")


def parse_iso_date(date_str: str) -> date:
    try:
        return datetime.strptime(date_str.strip(), "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid date format '{date_str}'. Expected YYYY-MM-DD.")


def _serialize_schedule_from_rules(
    counsellor_id: int,
    rules: List[CounsellorAvailability],
    leaves: List[CounsellorUnavailableDate],
) -> dict:
    is_configured = len(rules) > 0
    schedule_tz = rules[0].timezone if rules else "UTC"

    by_day_period: Dict[Tuple[int, str], CounsellorAvailability] = {
        (r.day_of_week, r.period.value): r for r in rules
    }

    days = []
    for dow in range(7):
        day_rules = [
            by_day_period[(dow, p.value)]
            for p in PERIOD_ORDER
            if (dow, p.value) in by_day_period
        ]
        # A day is active unless explicitly stored as inactive
        day_active = any(r.is_active for r in day_rules) if day_rules else True

        periods_out = []
        for p in PERIOD_ORDER:
            existing = by_day_period.get((dow, p.value))
            def_start, def_end, def_enabled = DEFAULT_PERIOD_CONFIG[p.value]
            if existing:
                periods_out.append({
                    "period": p.value,
                    "start_time": existing.start_time,
                    "end_time": existing.end_time,
                    "is_enabled": bool(existing.is_enabled),
                })
            else:
                periods_out.append({
                    "period": p.value,
                    "start_time": def_start,
                    "end_time": def_end,
                    "is_enabled": def_enabled if not is_configured else False,
                })

        days.append({
            "day_of_week": dow,
            "day_name": WEEKDAY_NAMES[dow],
            "is_active": day_active,
            "periods": periods_out,
        })

    unavailable_out = [
        {
            "id": lv.id,
            "date": lv.unavailable_date,
            "reason": lv.reason,
        }
        for lv in sorted(leaves, key=lambda x: x.unavailable_date)
        if lv.is_active
    ]

    return {
        "counsellor_id": counsellor_id,
        "timezone": schedule_tz,
        "is_configured": is_configured,
        "days": days,
        "unavailable_dates": unavailable_out,
    }


def get_counsellor_schedule(db: Session, counsellor_id: int) -> dict:
    rules = db.execute(
        select(CounsellorAvailability).where(
            CounsellorAvailability.counsellor_id == counsellor_id
        )
    ).scalars().all()
    leaves = db.execute(
        select(CounsellorUnavailableDate).where(
            CounsellorUnavailableDate.counsellor_id == counsellor_id,
            CounsellorUnavailableDate.is_active == True,
        )
    ).scalars().all()
    return _serialize_schedule_from_rules(counsellor_id, list(rules), list(leaves))


def _ensure_materialized_rules(db: Session, counsellor_id: int, ts: str) -> List[CounsellorAvailability]:
    rules = list(
        db.execute(
            select(CounsellorAvailability).where(
                CounsellorAvailability.counsellor_id == counsellor_id
            )
        ).scalars().all()
    )
    if rules:
        return rules

    created: List[CounsellorAvailability] = []
    for dow in range(7):
        for p in PERIOD_ORDER:
            s_t, e_t, enabled = DEFAULT_PERIOD_CONFIG[p.value]
            row = CounsellorAvailability(
                counsellor_id=counsellor_id,
                day_of_week=dow,
                period=p,
                start_time=s_t,
                end_time=e_t,
                is_enabled=enabled,
                is_active=True,
                timezone="UTC",
                created_at=ts,
                updated_at=ts,
            )
            db.add(row)
            created.append(row)
    db.flush()
    return created


def save_weekly_availability(
    db: Session,
    cp: CounsellorProfile,
    payload: WeeklyAvailabilityUpdateRequest,
) -> dict:
    validate_timezone_name(payload.timezone)
    tz_clean = payload.timezone.strip() or "UTC"
    ts = now_iso()

    existing_rules = db.execute(
        select(CounsellorAvailability).where(
            CounsellorAvailability.counsellor_id == cp.id
        )
    ).scalars().all()
    by_key = {(r.day_of_week, r.period.value): r for r in existing_rules}

    incoming_by_day = {d.day_of_week: d for d in payload.days}

    for dow in range(7):
        day_in = incoming_by_day.get(dow)
        if day_in is not None:
            day_active = day_in.is_active
            periods_in = {p.period: p for p in day_in.periods}
        else:
            day_active = False
            periods_in = {}

        for p in PERIOD_ORDER:
            def_start, def_end, _ = DEFAULT_PERIOD_CONFIG[p.value]
            p_in = periods_in.get(p.value)
            start_t = p_in.start_time if p_in else def_start
            end_t = p_in.end_time if p_in else def_end
            is_enabled = p_in.is_enabled if p_in else False

            row = by_key.get((dow, p.value))
            if row is not None:
                row.start_time = start_t
                row.end_time = end_t
                row.is_enabled = is_enabled
                row.is_active = day_active
                row.timezone = tz_clean
                row.updated_at = ts
            else:
                db.add(
                    CounsellorAvailability(
                        counsellor_id=cp.id,
                        day_of_week=dow,
                        period=p,
                        start_time=start_t,
                        end_time=end_t,
                        is_enabled=is_enabled,
                        is_active=day_active,
                        timezone=tz_clean,
                        created_at=ts,
                        updated_at=ts,
                    )
                )

    db.flush()
    return get_counsellor_schedule(db, cp.id)


def toggle_period_availability(
    db: Session,
    cp: CounsellorProfile,
    payload: TogglePeriodRequest,
) -> dict:
    ts = now_iso()
    rules = _ensure_materialized_rules(db, cp.id, ts)

    target_days = [payload.day_of_week] if payload.day_of_week is not None else list(range(7))
    by_day: Dict[int, List[CounsellorAvailability]] = {d: [] for d in range(7)}
    for r in rules:
        by_day[r.day_of_week].append(r)

    for dow in target_days:
        day_rows = by_day[dow]
        target_row = next((r for r in day_rows if r.period.value == payload.period), None)
        if not target_row:
            continue
        if payload.start_time is not None:
            target_row.start_time = payload.start_time
        if payload.end_time is not None:
            target_row.end_time = payload.end_time
        if target_row.start_time >= target_row.end_time:
            raise HTTPException(
                status_code=400,
                detail=f"{payload.period} start_time must be before end_time.",
            )
        target_row.is_enabled = payload.is_enabled
        if payload.is_active is not None:
            for r in day_rows:
                r.is_active = payload.is_active
                r.updated_at = ts
        target_row.updated_at = ts

        # Check non-overlap among enabled periods on that weekday
        enabled = sorted(
            [(r.start_time, r.end_time, r.period.value) for r in day_rows if r.is_enabled],
            key=lambda x: x[0],
        )
        for i in range(len(enabled) - 1):
            if enabled[i][1] > enabled[i + 1][0]:
                raise HTTPException(
                    status_code=400,
                    detail=f"Enabled periods '{enabled[i][2]}' and '{enabled[i + 1][2]}' overlap.",
                )

    db.flush()
    return get_counsellor_schedule(db, cp.id)


def add_unavailable_date(
    db: Session,
    cp: CounsellorProfile,
    date_str: str,
    reason: Optional[str] = None,
) -> dict:
    parsed = parse_iso_date(date_str)
    canonical = parsed.isoformat()
    ts = now_iso()

    existing = db.execute(
        select(CounsellorUnavailableDate).where(
            CounsellorUnavailableDate.counsellor_id == cp.id,
            CounsellorUnavailableDate.unavailable_date == canonical,
        )
    ).scalar_one_or_none()

    if existing:
        if existing.is_active:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"{canonical} is already marked as unavailable.",
            )
        existing.is_active = True
        existing.reason = reason
        existing.updated_at = ts
        db.flush()
        return {"id": existing.id, "date": existing.unavailable_date, "reason": existing.reason}

    row = CounsellorUnavailableDate(
        counsellor_id=cp.id,
        unavailable_date=canonical,
        reason=reason,
        is_active=True,
        created_at=ts,
        updated_at=ts,
    )
    db.add(row)
    db.flush()
    return {"id": row.id, "date": row.unavailable_date, "reason": row.reason}


def remove_unavailable_date(
    db: Session,
    cp: CounsellorProfile,
    leave_id: int,
) -> None:
    row = db.get(CounsellorUnavailableDate, leave_id)
    if not row:
        raise HTTPException(status_code=404, detail="Unavailable date not found.")
    if row.counsellor_id != cp.id:
        raise HTTPException(
            status_code=403,
            detail="Not authorized to modify another counsellor's availability.",
        )
    db.delete(row)
    db.flush()


def get_available_slots(
    db: Session,
    cp: CounsellorProfile,
    target_date_str: str,
    appointment_type: str = "face-to-face",
    target_tz_name: Optional[str] = None,
) -> dict:
    d_req = parse_iso_date(target_date_str)
    try:
        apt_type = AppointmentType(appointment_type)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid appointment type: {appointment_type}")

    duration = APPOINTMENT_DURATION_MAP[apt_type]
    schedule = get_counsellor_schedule(db, cp.id)
    sched_tz_name = schedule["timezone"]
    sched_tz = validate_timezone_name(sched_tz_name)
    display_tz_name = (target_tz_name or sched_tz_name).strip() or sched_tz_name
    display_tz = validate_timezone_name(display_tz_name)

    now_utc = datetime.now(timezone.utc)
    now_disp = now_utc.astimezone(display_tz)
    if d_req < now_disp.date():
        return {
            "counsellor_id": cp.id,
            "date": d_req.isoformat(),
            "appointment_type": apt_type.value,
            "duration_minutes": duration,
            "timezone": display_tz_name,
            "counsellor_timezone": sched_tz_name,
            "is_available_day": False,
            "is_unavailable_date": False,
            "unavailable_reason": "Cannot book appointments in the past.",
            "slots": [],
        }

    leave_map: Dict[str, Optional[str]] = {
        lv["date"]: lv["reason"] for lv in schedule["unavailable_dates"]
    }
    days_by_dow = {d["day_of_week"]: d for d in schedule["days"]}

    same_tz = target_tz_name is None or display_tz_name == sched_tz_name
    if same_tz and d_req.isoformat() in leave_map:
        return {
            "counsellor_id": cp.id,
            "date": d_req.isoformat(),
            "appointment_type": apt_type.value,
            "duration_minutes": duration,
            "timezone": display_tz_name,
            "counsellor_timezone": sched_tz_name,
            "is_available_day": False,
            "is_unavailable_date": True,
            "unavailable_reason": leave_map[d_req.isoformat()] or "Counsellor is unavailable on this date.",
            "slots": [],
        }

    candidate_dates = [d_req] if same_tz else [d_req - timedelta(days=1), d_req, d_req + timedelta(days=1)]
    candidate_strs = [c.isoformat() for c in candidate_dates]

    existing_apts = db.execute(
        select(Appointment).where(
            Appointment.counsellor_id == cp.id,
            Appointment.appointment_date.in_(candidate_strs),
            Appointment.status != AppointmentStatus.CANCELLED,
        )
    ).scalars().all()

    booked_by_date: Dict[str, List[Tuple[int, int]]] = {}
    for a in existing_apts:
        s_min = parse_hhmm_minutes(a.appointment_time)
        booked_by_date.setdefault(a.appointment_date, []).append((s_min, s_min + a.duration_minutes))

    slots: List[dict] = []
    any_day_active = False

    for c_date in candidate_dates:
        c_str = c_date.isoformat()
        if c_str in leave_map:
            continue

        day_cfg = days_by_dow.get(c_date.weekday())
        if not day_cfg or not day_cfg["is_active"]:
            continue

        any_day_active = True
        booked_ranges = booked_by_date.get(c_str, [])

        for p_cfg in day_cfg["periods"]:
            if not p_cfg["is_enabled"]:
                continue
            p_start = parse_hhmm_minutes(p_cfg["start_time"])
            p_end = parse_hhmm_minutes(p_cfg["end_time"])

            cur = p_start
            while cur + duration <= p_end:
                slot_end = cur + duration
                start_local = datetime.combine(
                    c_date, time(cur // 60, cur % 60), tzinfo=sched_tz
                )
                # Filter out slots already in the past
                if start_local >= now_utc.astimezone(sched_tz):
                    overlaps = any(cur < b_end and b_start < slot_end for b_start, b_end in booked_ranges)
                    if not overlaps:
                        disp_start = start_local.astimezone(display_tz)
                        if disp_start.date() == d_req:
                            disp_end = (start_local + timedelta(minutes=duration)).astimezone(display_tz)
                            slots.append({
                                "time": disp_start.strftime("%H:%M"),
                                "end_time": disp_end.strftime("%H:%M"),
                                "period": p_cfg["period"],
                                "counsellor_date": c_str,
                                "counsellor_time": f"{cur // 60:02d}:{cur % 60:02d}",
                                "available": True,
                            })
                cur += duration

    slots.sort(key=lambda s: (s["time"], s["counsellor_date"]))

    return {
        "counsellor_id": cp.id,
        "date": d_req.isoformat(),
        "appointment_type": apt_type.value,
        "duration_minutes": duration,
        "timezone": display_tz_name,
        "counsellor_timezone": sched_tz_name,
        "is_available_day": any_day_active,
        "is_unavailable_date": False,
        "unavailable_reason": None if any_day_active else "Counsellor has no active working periods on this weekday.",
        "slots": slots,
    }


def validate_and_resolve_booking(
    db: Session,
    cp: CounsellorProfile,
    student_id: int,
    apt_type: AppointmentType,
    date_str: str,
    time_str: str,
    request_timezone: Optional[str] = None,
    exclude_appointment_id: Optional[int] = None,
) -> Tuple[str, str, int]:
    """
    Validate booking/reschedule against availability, unavailable dates, working hours,
    timezone conversion, and overlapping appointments (both counsellor and student).
    Must be called while holding counsellor_booking_guard(db, cp.id).
    Returns canonical (counsellor_date, counsellor_time, duration_minutes).
    """
    d_req = parse_iso_date(date_str)
    req_min = parse_hhmm_minutes(time_str)
    duration = APPOINTMENT_DURATION_MAP[apt_type]

    schedule = get_counsellor_schedule(db, cp.id)
    sched_tz_name = schedule["timezone"]
    sched_tz = validate_timezone_name(sched_tz_name)

    if request_timezone:
        req_tz = validate_timezone_name(request_timezone)
        dt_req = datetime.combine(d_req, time(req_min // 60, req_min % 60), tzinfo=req_tz)
        dt_sched = dt_req.astimezone(sched_tz)
        canon_date = dt_sched.date().isoformat()
        canon_time = dt_sched.strftime("%H:%M")
        canon_min = dt_sched.hour * 60 + dt_sched.minute
        slot_dt_utc = dt_sched.astimezone(timezone.utc)
        canon_weekday = dt_sched.date().weekday()
    else:
        canon_date = d_req.isoformat()
        canon_time = f"{req_min // 60:02d}:{req_min % 60:02d}"
        canon_min = req_min
        dt_sched = datetime.combine(d_req, time(req_min // 60, req_min % 60), tzinfo=sched_tz)
        slot_dt_utc = dt_sched.astimezone(timezone.utc)
        canon_weekday = d_req.weekday()

    # Reject past slots (2-minute tolerance for instant live requests)
    now_utc = datetime.now(timezone.utc)
    if slot_dt_utc < now_utc - timedelta(minutes=2):
        raise HTTPException(
            status_code=400,
            detail="Cannot book or reschedule an appointment in the past.",
        )

    # Check unavailable / leave date
    leave_row = db.execute(
        select(CounsellorUnavailableDate).where(
            CounsellorUnavailableDate.counsellor_id == cp.id,
            CounsellorUnavailableDate.unavailable_date == canon_date,
            CounsellorUnavailableDate.is_active == True,
        )
    ).scalar_one_or_none()
    if leave_row:
        reason_suffix = f" ({leave_row.reason})" if leave_row.reason else ""
        raise HTTPException(
            status_code=400,
            detail=f"Counsellor is unavailable on {canon_date}{reason_suffix}.",
        )

    if apt_type == AppointmentType.LIVE:
        if cp.availability_status != AvailabilityStatus.AVAILABLE:
            raise HTTPException(
                status_code=400,
                detail="Counsellor is not currently available for live counselling.",
            )
    else:
        day_cfg = next((d for d in schedule["days"] if d["day_of_week"] == canon_weekday), None)
        if not day_cfg or not day_cfg["is_active"]:
            raise HTTPException(
                status_code=400,
                detail=f"Counsellor does not work on {WEEKDAY_NAMES[canon_weekday]}s.",
            )
        slot_end_min = canon_min + duration
        fits_period = any(
            p["is_enabled"]
            and parse_hhmm_minutes(p["start_time"]) <= canon_min
            and slot_end_min <= parse_hhmm_minutes(p["end_time"])
            for p in day_cfg["periods"]
        )
        if not fits_period:
            raise HTTPException(
                status_code=400,
                detail="Selected time is outside the counsellor's configured working hours.",
            )

    # Check overlapping active appointments for the counsellor
    counsellor_q = select(Appointment).where(
        Appointment.counsellor_id == cp.id,
        Appointment.appointment_date == canon_date,
        Appointment.status != AppointmentStatus.CANCELLED,
    )
    if exclude_appointment_id is not None:
        counsellor_q = counsellor_q.where(Appointment.id != exclude_appointment_id)

    slot_end_min = canon_min + duration
    for existing in db.execute(counsellor_q).scalars().all():
        ex_start = parse_hhmm_minutes(existing.appointment_time)
        ex_end = ex_start + existing.duration_minutes
        if canon_min < ex_end and ex_start < slot_end_min:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This time slot is already booked or overlaps with an existing appointment.",
            )

    # Check overlapping active appointments for the student
    student_q = select(Appointment).where(
        Appointment.student_id == student_id,
        Appointment.appointment_date == canon_date,
        Appointment.status != AppointmentStatus.CANCELLED,
    )
    if exclude_appointment_id is not None:
        student_q = student_q.where(Appointment.id != exclude_appointment_id)

    for existing in db.execute(student_q).scalars().all():
        ex_start = parse_hhmm_minutes(existing.appointment_time)
        ex_end = ex_start + existing.duration_minutes
        if canon_min < ex_end and ex_start < slot_end_min:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You already have another appointment overlapping this time slot.",
            )

    return canon_date, canon_time, duration
