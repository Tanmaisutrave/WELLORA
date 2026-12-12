"""
Counsellor Availability schemas – weekly schedule, period toggles, unavailable dates, and open slots.
"""
from __future__ import annotations

import re
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator, model_validator

HHMM_RE = re.compile(r"^\d{2}:\d{2}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
VALID_PERIODS = ("morning", "afternoon", "evening")


def _validate_hhmm(value: str, field_name: str) -> str:
    v = value.strip()
    if not HHMM_RE.match(v):
        raise ValueError(f"{field_name} must be in HH:MM format.")
    hh, mm = map(int, v.split(":"))
    if hh < 0 or hh > 23 or mm < 0 or mm > 59:
        raise ValueError(f"{field_name} must be a valid 24-hour time (00:00–23:59).")
    return v


class PeriodRuleIn(BaseModel):
    period: str
    start_time: str
    end_time: str
    is_enabled: bool = True

    @field_validator("period")
    @classmethod
    def check_period(cls, v: str) -> str:
        val = v.strip().lower()
        if val not in VALID_PERIODS:
            raise ValueError(f"period must be one of {VALID_PERIODS}.")
        return val

    @field_validator("start_time")
    @classmethod
    def check_start(cls, v: str) -> str:
        return _validate_hhmm(v, "start_time")

    @field_validator("end_time")
    @classmethod
    def check_end(cls, v: str) -> str:
        return _validate_hhmm(v, "end_time")

    @model_validator(mode="after")
    def check_order(self) -> "PeriodRuleIn":
        if self.start_time >= self.end_time:
            raise ValueError(f"{self.period} start_time ({self.start_time}) must be before end_time ({self.end_time}).")
        return self


class WeekdayScheduleIn(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    is_active: bool = True
    periods: List[PeriodRuleIn]

    @model_validator(mode="after")
    def check_periods(self) -> "WeekdayScheduleIn":
        seen = set()
        for p in self.periods:
            if p.period in seen:
                raise ValueError(f"Duplicate period '{p.period}' for day_of_week={self.day_of_week}.")
            seen.add(p.period)
        # Ensure enabled periods on the same day do not overlap
        enabled = sorted(
            [(p.start_time, p.end_time, p.period) for p in self.periods if p.is_enabled],
            key=lambda x: x[0],
        )
        for i in range(len(enabled) - 1):
            if enabled[i][1] > enabled[i + 1][0]:
                raise ValueError(
                    f"Enabled periods '{enabled[i][2]}' ({enabled[i][0]}–{enabled[i][1]}) and "
                    f"'{enabled[i + 1][2]}' ({enabled[i + 1][0]}–{enabled[i + 1][1]}) overlap on day_of_week={self.day_of_week}."
                )
        return self


class WeeklyAvailabilityUpdateRequest(BaseModel):
    timezone: str = "UTC"
    days: List[WeekdayScheduleIn]

    @model_validator(mode="after")
    def check_days(self) -> "WeeklyAvailabilityUpdateRequest":
        seen = set()
        for d in self.days:
            if d.day_of_week in seen:
                raise ValueError(f"Duplicate day_of_week={d.day_of_week}.")
            seen.add(d.day_of_week)
        return self


class TogglePeriodRequest(BaseModel):
    day_of_week: Optional[int] = Field(default=None, ge=0, le=6)
    period: str
    is_enabled: bool
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    is_active: Optional[bool] = None

    @field_validator("period")
    @classmethod
    def check_period(cls, v: str) -> str:
        val = v.strip().lower()
        if val not in VALID_PERIODS:
            raise ValueError(f"period must be one of {VALID_PERIODS}.")
        return val

    @field_validator("start_time")
    @classmethod
    def check_start(cls, v: Optional[str]) -> Optional[str]:
        return _validate_hhmm(v, "start_time") if v is not None else None

    @field_validator("end_time")
    @classmethod
    def check_end(cls, v: Optional[str]) -> Optional[str]:
        return _validate_hhmm(v, "end_time") if v is not None else None


class UnavailableDateCreateRequest(BaseModel):
    date: str
    reason: Optional[str] = Field(default=None, max_length=255)

    @field_validator("date")
    @classmethod
    def check_date(cls, v: str) -> str:
        s = v.strip()
        if not DATE_RE.match(s):
            raise ValueError("date must be in YYYY-MM-DD format.")
        return s

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None
