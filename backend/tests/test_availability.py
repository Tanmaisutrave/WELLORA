"""
Tests for Counsellor Availability Management, dynamic slot generation,
timezone date-boundary handling, RBAC, and concurrency-safe booking.
"""
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models.audit import AuditLog
from app.models.user import AvailabilityStatus, CounsellorProfile, StudentProfile, User, UserRole
from tests.conftest import NOW, auth_headers, get_token


def _weekly_payload(day_overrides: dict | None = None, timezone_name: str = "UTC") -> dict:
    overrides = day_overrides or {}
    days = []
    for dow in range(7):
        if dow in overrides:
            days.append({"day_of_week": dow, **overrides[dow]})
        else:
            days.append({
                "day_of_week": dow,
                "is_active": dow < 5,
                "periods": [
                    {"period": "morning", "start_time": "09:00", "end_time": "12:00", "is_enabled": dow < 5},
                    {"period": "afternoon", "start_time": "13:00", "end_time": "17:00", "is_enabled": dow < 5},
                    {"period": "evening", "start_time": "17:00", "end_time": "19:00", "is_enabled": False},
                ],
            })
    return {"timezone": timezone_name, "days": days}


class TestAvailabilitySchedule:
    def test_save_and_retrieve_weekly_availability_with_independent_periods(self, client, counsellor_user):
        c_user, cp = counsellor_user
        c_token = get_token(client, c_user.email, "Counsel@1234")

        # Configure Monday (0): Morning + Evening enabled, Afternoon disabled
        # Configure Tuesday (1): Afternoon only with custom hours
        # Configure Sunday (6): Inactive
        payload = _weekly_payload({
            0: {
                "is_active": True,
                "periods": [
                    {"period": "morning", "start_time": "08:30", "end_time": "11:30", "is_enabled": True},
                    {"period": "afternoon", "start_time": "13:00", "end_time": "17:00", "is_enabled": False},
                    {"period": "evening", "start_time": "17:30", "end_time": "20:00", "is_enabled": True},
                ],
            },
            1: {
                "is_active": True,
                "periods": [
                    {"period": "morning", "start_time": "09:00", "end_time": "12:00", "is_enabled": False},
                    {"period": "afternoon", "start_time": "14:00", "end_time": "16:30", "is_enabled": True},
                    {"period": "evening", "start_time": "17:00", "end_time": "19:00", "is_enabled": False},
                ],
            },
        })

        put_resp = client.put("/api/v1/counsellors/availability", headers=auth_headers(c_token), json=payload)
        assert put_resp.status_code == 200, put_resp.text
        saved = put_resp.json()
        assert saved["is_configured"] is True
        assert saved["counsellor_id"] == cp.id

        # Retrieve fresh and verify persistence
        get_resp = client.get("/api/v1/counsellors/availability", headers=auth_headers(c_token))
        assert get_resp.status_code == 200
        fetched = get_resp.json()
        mon = fetched["days"][0]
        tue = fetched["days"][1]
        sun = fetched["days"][6]

        assert mon["is_active"] is True
        assert {p["period"]: p["is_enabled"] for p in mon["periods"]} == {
            "morning": True,
            "afternoon": False,
            "evening": True,
        }
        assert mon["periods"][2]["start_time"] == "17:30"
        assert {p["period"]: p["is_enabled"] for p in tue["periods"]} == {
            "morning": False,
            "afternoon": True,
            "evening": False,
        }
        assert sun["is_active"] is False

    def test_disable_individual_period_and_reject_invalid_hours(self, client, counsellor_user):
        c_user, _ = counsellor_user
        c_token = get_token(client, c_user.email, "Counsel@1234")

        # Disable morning on Monday (day_of_week=0)
        patch_resp = client.patch(
            "/api/v1/counsellors/availability/periods",
            headers=auth_headers(c_token),
            json={"day_of_week": 0, "period": "morning", "is_enabled": False},
        )
        assert patch_resp.status_code == 200
        mon_periods = {p["period"]: p["is_enabled"] for p in patch_resp.json()["days"][0]["periods"]}
        assert mon_periods["morning"] is False
        assert mon_periods["afternoon"] is True

        # Reject invalid start_time >= end_time
        bad_time = client.put(
            "/api/v1/counsellors/availability",
            headers=auth_headers(c_token),
            json=_weekly_payload({
                0: {
                    "is_active": True,
                    "periods": [
                        {"period": "morning", "start_time": "12:00", "end_time": "09:00", "is_enabled": True},
                        {"period": "afternoon", "start_time": "13:00", "end_time": "17:00", "is_enabled": False},
                        {"period": "evening", "start_time": "17:00", "end_time": "19:00", "is_enabled": False},
                    ],
                }
            }),
        )
        assert bad_time.status_code == 422

        # Reject overlapping enabled periods
        overlap_period = client.put(
            "/api/v1/counsellors/availability",
            headers=auth_headers(c_token),
            json=_weekly_payload({
                0: {
                    "is_active": True,
                    "periods": [
                        {"period": "morning", "start_time": "09:00", "end_time": "14:00", "is_enabled": True},
                        {"period": "afternoon", "start_time": "13:00", "end_time": "17:00", "is_enabled": True},
                        {"period": "evening", "start_time": "17:00", "end_time": "19:00", "is_enabled": False},
                    ],
                }
            }),
        )
        assert overlap_period.status_code == 422

    def test_unavailable_dates_block_slots_and_bookings(self, client, counsellor_user, student_user):
        c_user, cp = counsellor_user
        s_user, _ = student_user
        c_token = get_token(client, c_user.email, "Counsel@1234")
        s_token = get_token(client, s_user.email, "Student@1234")

        # Mark 2027-01-18 (Monday) unavailable
        add_resp = client.post(
            "/api/v1/counsellors/availability/unavailable-dates",
            headers=auth_headers(c_token),
            json={"date": "2027-01-18", "reason": "Annual Leave"},
        )
        assert add_resp.status_code == 201
        leave_id = add_resp.json()["id"]

        # Duplicate active date returns 409
        dup_resp = client.post(
            "/api/v1/counsellors/availability/unavailable-dates",
            headers=auth_headers(c_token),
            json={"date": "2027-01-18"},
        )
        assert dup_resp.status_code == 409

        # Slots endpoint reports unavailable date & 0 slots
        slots_resp = client.get(
            f"/api/v1/counsellors/{cp.id}/available-slots?date=2027-01-18",
            headers=auth_headers(s_token),
        )
        assert slots_resp.status_code == 200
        s_data = slots_resp.json()
        assert s_data["is_unavailable_date"] is True
        assert s_data["slots"] == []

        # Booking on unavailable date is rejected
        book_resp = client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-18", "time": "09:00"},
        )
        assert book_resp.status_code == 400
        assert "unavailable" in book_resp.json()["detail"].lower()

        # Remove leave date -> slots return and booking succeeds
        del_resp = client.delete(
            f"/api/v1/counsellors/availability/unavailable-dates/{leave_id}",
            headers=auth_headers(c_token),
        )
        assert del_resp.status_code == 200
        slots_after = client.get(
            f"/api/v1/counsellors/{cp.id}/available-slots?date=2027-01-18",
            headers=auth_headers(s_token),
        ).json()
        assert slots_after["is_unavailable_date"] is False
        assert len(slots_after["slots"]) > 0


class TestSlotGenerationAndBookingValidation:
    def test_slots_match_configured_periods_and_reject_outside_hours(
        self, client, counsellor_user, student_user
    ):
        c_user, cp = counsellor_user
        s_user, _ = student_user
        c_token = get_token(client, c_user.email, "Counsel@1234")
        s_token = get_token(client, s_user.email, "Student@1234")

        # 2027-01-18 is Monday (dow=0): enable ONLY Evening 17:00-19:00; disable Morning & Afternoon; Sunday off
        client.put(
            "/api/v1/counsellors/availability",
            headers=auth_headers(c_token),
            json=_weekly_payload({
                0: {
                    "is_active": True,
                    "periods": [
                        {"period": "morning", "start_time": "09:00", "end_time": "12:00", "is_enabled": False},
                        {"period": "afternoon", "start_time": "13:00", "end_time": "17:00", "is_enabled": False},
                        {"period": "evening", "start_time": "17:00", "end_time": "19:00", "is_enabled": True},
                    ],
                },
            }),
        )

        # Available F2F (50-min) slots on Monday 2027-01-18: 17:00 (17:00-17:50), 17:50 (17:50-18:40)
        # Note: 18:40 + 50 = 19:30 > 19:00 so it must NOT appear
        slots_resp = client.get(
            f"/api/v1/counsellors/{cp.id}/available-slots?date=2027-01-18&appointment_type=face-to-face",
            headers=auth_headers(s_token),
        )
        assert slots_resp.status_code == 200
        times = [s["time"] for s in slots_resp.json()["slots"]]
        assert times == ["17:00", "17:50"]

        # Inactive weekday (Sunday 2027-01-17) has no slots & rejects booking
        sun_slots = client.get(
            f"/api/v1/counsellors/{cp.id}/available-slots?date=2027-01-17",
            headers=auth_headers(s_token),
        ).json()
        assert sun_slots["is_available_day"] is False
        assert sun_slots["slots"] == []
        assert client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-17", "time": "10:00"},
        ).status_code == 400

        # Morning disabled on Monday -> 09:00 rejected; 18:30 (ends 19:20 > 19:00) rejected
        assert client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-18", "time": "09:00"},
        ).status_code == 400
        assert client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-18", "time": "18:30"},
        ).status_code == 400

        # Book valid 17:00 Evening slot -> succeeds and removes 17:00 from open slots
        ok_resp = client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-18", "time": "17:00"},
        )
        assert ok_resp.status_code == 201
        apt_id = ok_resp.json()["id"]

        after_slots = client.get(
            f"/api/v1/counsellors/{cp.id}/available-slots?date=2027-01-18&appointment_type=face-to-face",
            headers=auth_headers(s_token),
        ).json()
        assert [s["time"] for s in after_slots["slots"]] == ["17:50"]

        # Calendar displays booked appointment
        cal_resp = client.get("/api/v1/counsellors/calendar?month=2027-01", headers=auth_headers(c_token))
        assert cal_resp.status_code == 200
        assert any(a["id"] == apt_id and a["time"] == "17:00" for a in cal_resp.json())

        # Cancelling frees the 17:00 slot again
        assert client.patch(f"/api/v1/appointments/{apt_id}/cancel", headers=auth_headers(s_token)).status_code == 200
        freed_slots = client.get(
            f"/api/v1/counsellors/{cp.id}/available-slots?date=2027-01-18&appointment_type=face-to-face",
            headers=auth_headers(s_token),
        ).json()
        assert [s["time"] for s in freed_slots["slots"]] == ["17:00", "17:50"]

    def test_overlapping_and_reschedule_prevention(
        self, client, counsellor_user, student_user, student_user_2
    ):
        c_user, cp = counsellor_user
        s1, _ = student_user
        s2, _ = student_user_2
        s1_token = get_token(client, s1.email, "Student@1234")
        s2_token = get_token(client, s2.email, "Student@1234")

        # Student 1 books 10:00 (10:00-10:50) on Friday 2027-01-15
        r1 = client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s1_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-15", "time": "10:00"},
        )
        assert r1.status_code == 201
        apt_id = r1.json()["id"]

        # Student 2 attempts exact same slot (10:00) AND overlapping slot (10:30) -> both 409 Conflict
        assert client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s2_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-15", "time": "10:00"},
        ).status_code == 409
        assert client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s2_token),
            json={"counsellor_id": cp.id, "appointment_type": "chat", "date": "2027-01-15", "time": "10:30"},
        ).status_code == 409

        # Non-overlapping slot (10:50) succeeds for Student 2
        r2 = client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s2_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-01-15", "time": "10:50"},
        )
        assert r2.status_code == 201

        # Rescheduling Student 1 into Student 2's slot (10:50) fails 409; outside hours (21:00) fails 400; 09:00 succeeds
        assert client.patch(
            f"/api/v1/appointments/{apt_id}/reschedule",
            headers=auth_headers(s1_token),
            json={"date": "2027-01-15", "time": "10:50"},
        ).status_code == 409
        assert client.patch(
            f"/api/v1/appointments/{apt_id}/reschedule",
            headers=auth_headers(s1_token),
            json={"date": "2027-01-15", "time": "21:00"},
        ).status_code == 400
        assert client.patch(
            f"/api/v1/appointments/{apt_id}/reschedule",
            headers=auth_headers(s1_token),
            json={"date": "2027-01-15", "time": "09:00"},
        ).status_code == 200

    def test_concurrent_double_booking_protection(self, tmp_path):
        db_file = tmp_path / "concurrent_booking.db"
        c_engine = create_engine(f"sqlite:///{db_file.as_posix()}", connect_args={"check_same_thread": False})
        CSession = sessionmaker(autocommit=False, autoflush=False, bind=c_engine)
        Base.metadata.create_all(bind=c_engine)

        s = CSession()
        c_u = User(
            email="con_c@wellora.edu", password_hash=hash_password("Counsel@1234"),
            name="Con Counsellor", role=UserRole.COUNSELLOR, is_active=True, created_at=NOW, updated_at=NOW,
        )
        s1_u = User(
            email="con_s1@wellora.edu", password_hash=hash_password("Student@1234"),
            name="Con Student 1", role=UserRole.STUDENT, is_active=True, created_at=NOW, updated_at=NOW,
        )
        s2_u = User(
            email="con_s2@wellora.edu", password_hash=hash_password("Student@1234"),
            name="Con Student 2", role=UserRole.STUDENT, is_active=True, created_at=NOW, updated_at=NOW,
        )
        s.add_all([c_u, s1_u, s2_u])
        s.flush()
        cp = CounsellorProfile(
            user_id=c_u.id, title="Counsellor", availability_status=AvailabilityStatus.AVAILABLE,
            created_at=NOW, updated_at=NOW,
        )
        sp1 = StudentProfile(
            user_id=s1_u.id, student_number="CON001", department="CS", year_of_study="1st Year",
            created_at=NOW, updated_at=NOW,
        )
        sp2 = StudentProfile(
            user_id=s2_u.id, student_number="CON002", department="CS", year_of_study="2nd Year",
            created_at=NOW, updated_at=NOW,
        )
        s.add_all([cp, sp1, sp2])
        s.commit()
        cp_id = cp.id
        s.close()

        def override_db():
            sess = CSession()
            try:
                yield sess
            finally:
                sess.close()

        app.dependency_overrides[get_db] = override_db
        try:
            with TestClient(app) as c1, TestClient(app) as c2:
                t1 = get_token(c1, "con_s1@wellora.edu", "Student@1234")
                t2 = get_token(c2, "con_s2@wellora.edu", "Student@1234")

                def attempt(client_inst, token):
                    return client_inst.post(
                        "/api/v1/appointments/",
                        headers=auth_headers(token),
                        json={
                            "counsellor_id": cp_id,
                            "appointment_type": "face-to-face",
                            "date": "2027-01-22",
                            "time": "10:00",
                        },
                    ).status_code

                with ThreadPoolExecutor(max_workers=2) as pool:
                    f1 = pool.submit(attempt, c1, t1)
                    f2 = pool.submit(attempt, c2, t2)
                    statuses = sorted([f1.result(), f2.result()])

                assert statuses == [201, 409], f"Expected [201, 409], got {statuses}"
        finally:
            app.dependency_overrides.clear()
            c_engine.dispose()

    def test_timezone_and_date_boundary_handling(self, client, counsellor_user, student_user):
        c_user, cp = counsellor_user
        s_user, _ = student_user
        c_token = get_token(client, c_user.email, "Counsel@1234")
        s_token = get_token(client, s_user.email, "Student@1234")

        # Counsellor is UTC and enables Monday (2027-01-18) late evening 19:00-21:00 UTC.
        # In Asia/Kolkata (UTC+05:30), 19:00 UTC Monday = 00:30 IST Tuesday (2027-01-19)!
        client.put(
            "/api/v1/counsellors/availability",
            headers=auth_headers(c_token),
            json=_weekly_payload({
                0: {
                    "is_active": True,
                    "periods": [
                        {"period": "morning", "start_time": "09:00", "end_time": "12:00", "is_enabled": False},
                        {"period": "afternoon", "start_time": "13:00", "end_time": "17:00", "is_enabled": False},
                        {"period": "evening", "start_time": "19:00", "end_time": "21:00", "is_enabled": True},
                    ],
                },
                1: {
                    "is_active": False,
                    "periods": [
                        {"period": "morning", "start_time": "09:00", "end_time": "12:00", "is_enabled": False},
                        {"period": "afternoon", "start_time": "13:00", "end_time": "17:00", "is_enabled": False},
                        {"period": "evening", "start_time": "17:00", "end_time": "19:00", "is_enabled": False},
                    ],
                },
            }, timezone_name="UTC"),
        )

        # Student queries Tuesday 2027-01-19 in Asia/Kolkata -> discovers 00:30 (from Monday 19:00 UTC)
        ist_slots = client.get(
            f"/api/v1/counsellors/{cp.id}/available-slots?date=2027-01-19&tz=Asia/Kolkata",
            headers=auth_headers(s_token),
        )
        assert ist_slots.status_code == 200
        slots = ist_slots.json()["slots"]
        assert any(
            s["time"] == "00:30" and s["counsellor_date"] == "2027-01-18" and s["counsellor_time"] == "19:00"
            for s in slots
        ), slots

        # Book Tuesday 2027-01-19 00:30 Asia/Kolkata -> maps to canonical Monday 2027-01-18 19:00 UTC
        book_resp = client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={
                "counsellor_id": cp.id,
                "appointment_type": "face-to-face",
                "date": "2027-01-19",
                "time": "00:30",
                "timezone": "Asia/Kolkata",
            },
        )
        assert book_resp.status_code == 201, book_resp.text
        assert book_resp.json()["date"] == "2027-01-18"
        assert book_resp.json()["time"] == "19:00"


class TestAvailabilityRBAC:
    def test_ownership_and_role_authorization(
        self, client, db, counsellor_user, student_user, admin_user
    ):
        c1_user, cp1 = counsellor_user
        s_user, _ = student_user

        # Second counsellor
        c2_user = User(
            email="othercounsel@wellora.edu", password_hash=hash_password("Counsel@1234"),
            name="Other Counsellor", role=UserRole.COUNSELLOR, is_active=True, created_at=NOW, updated_at=NOW,
        )
        db.add(c2_user)
        db.flush()
        cp2 = CounsellorProfile(
            user_id=c2_user.id, title="Other", availability_status=AvailabilityStatus.AVAILABLE,
            created_at=NOW, updated_at=NOW,
        )
        db.add(cp2)
        db.commit()

        c1_token = get_token(client, c1_user.email, "Counsel@1234")
        c2_token = get_token(client, c2_user.email, "Counsel@1234")
        s_token = get_token(client, s_user.email, "Student@1234")
        a_token = get_token(client, admin_user.email, "Admin@1234")

        # Unauthenticated blocked
        assert client.get("/api/v1/counsellors/availability").status_code == 401
        assert client.get(f"/api/v1/counsellors/{cp1.id}/available-slots?date=2027-01-18").status_code == 401

        # Student cannot view/modify counsellor availability endpoints or admin endpoints
        assert client.get("/api/v1/counsellors/availability", headers=auth_headers(s_token)).status_code == 403
        assert client.put("/api/v1/counsellors/availability", headers=auth_headers(s_token), json=_weekly_payload()).status_code == 403
        assert client.post(
            "/api/v1/counsellors/availability/unavailable-dates",
            headers=auth_headers(s_token),
            json={"date": "2027-02-01"},
        ).status_code == 403
        assert client.get(f"/api/v1/counsellors/admin/{cp1.id}/availability", headers=auth_headers(s_token)).status_code == 403

        # Counsellor 1 creates an unavailable date; Counsellor 2 cannot delete it (403)
        leave = client.post(
            "/api/v1/counsellors/availability/unavailable-dates",
            headers=auth_headers(c1_token),
            json={"date": "2027-02-05", "reason": "Leave"},
        )
        assert leave.status_code == 201
        leave_id = leave.json()["id"]
        assert client.delete(
            f"/api/v1/counsellors/availability/unavailable-dates/{leave_id}",
            headers=auth_headers(c2_token),
        ).status_code == 403

        # Counsellor cannot access admin availability management endpoints
        assert client.get(f"/api/v1/counsellors/admin/{cp2.id}/availability", headers=auth_headers(c1_token)).status_code == 403
        assert client.put(
            f"/api/v1/counsellors/admin/{cp2.id}/availability",
            headers=auth_headers(c1_token),
            json=_weekly_payload(),
        ).status_code == 403

        # Admin CAN inspect & update counsellor availability (audited)
        assert client.get(f"/api/v1/counsellors/admin/{cp1.id}/availability", headers=auth_headers(a_token)).status_code == 200
        adm_put = client.put(
            f"/api/v1/counsellors/admin/{cp1.id}/availability",
            headers=auth_headers(a_token),
            json=_weekly_payload(timezone_name="Europe/London"),
        )
        assert adm_put.status_code == 200
        assert adm_put.json()["timezone"] == "Europe/London"
        audit_row = db.execute(
            select(AuditLog).where(AuditLog.action == "admin_counsellor_availability_updated")
        ).scalar_one_or_none()
        assert audit_row is not None
