"""
Tests for appointment booking, access control, and status transitions.
"""
from tests.conftest import get_token, auth_headers


class TestAppointmentBooking:
    def test_student_can_book(self, client, student_user, counsellor_user):
        s_user, _ = student_user
        c_user, cp = counsellor_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.post("/api/v1/appointments/", headers=auth_headers(token), json={
            "counsellor_id": cp.id,
            "appointment_type": "face-to-face",
            "date": "2027-01-15",
            "time": "10:00",
            "notes": "Initial session",
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["status"] == "pending"
        assert data["type"] == "face-to-face"

    def test_booking_invalid_counsellor(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.post("/api/v1/appointments/", headers=auth_headers(token), json={
            "counsellor_id": 99999,
            "appointment_type": "chat",
            "date": "2027-01-15",
            "time": "11:00",
        })
        assert resp.status_code == 404

    def test_counsellor_cannot_book(self, client, counsellor_user, student_user):
        c_user, cp = counsellor_user
        s_user, sp = student_user
        token = get_token(client, c_user.email, "Counsel@1234")
        resp = client.post("/api/v1/appointments/", headers=auth_headers(token), json={
            "counsellor_id": cp.id,
            "appointment_type": "face-to-face",
            "date": "2027-01-15",
            "time": "10:00",
        })
        assert resp.status_code == 403

    def test_list_own_appointments_only(self, client, student_user, student_user_2, counsellor_user, db):
        """Student can only see their own appointments."""
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso
        s1, sp1 = student_user
        s2, sp2 = student_user_2
        _, cp = counsellor_user

        apt = Appointment(
            student_id=sp2.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.CHAT,
            status=AppointmentStatus.PENDING,
            appointment_date="2027-01-20", appointment_time="09:00",
            duration_minutes=40, created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(apt)
        db.commit()

        token = get_token(client, s1.email, "Student@1234")
        resp = client.get("/api/v1/appointments/", headers=auth_headers(token))
        assert resp.status_code == 200
        ids = [a["student_id"] for a in resp.json()["items"]]
        assert all(sid == sp1.id for sid in ids), "Student sees another student's appointment"


class TestAppointmentStatusFlow:
    def test_counsellor_confirms_appointment(self, client, student_user, counsellor_user, db):
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso
        _, sp = student_user
        c_user, cp = counsellor_user

        apt = Appointment(
            student_id=sp.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.FACE_TO_FACE,
            status=AppointmentStatus.PENDING,
            appointment_date="2027-01-20", appointment_time="10:00",
            duration_minutes=50, created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(apt)
        db.commit()

        token = get_token(client, c_user.email, "Counsel@1234")
        resp = client.patch(
            f"/api/v1/appointments/{apt.id}/status",
            headers=auth_headers(token),
            json={"status": "confirmed"},
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "confirmed"

    def test_student_cancels_own(self, client, student_user, counsellor_user, db):
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso
        s_user, sp = student_user
        _, cp = counsellor_user

        apt = Appointment(
            student_id=sp.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.CHAT,
            status=AppointmentStatus.PENDING,
            appointment_date="2027-02-01", appointment_time="12:00",
            duration_minutes=40, created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(apt)
        db.commit()

        token = get_token(client, s_user.email, "Student@1234")
        resp = client.patch(
            f"/api/v1/appointments/{apt.id}/cancel",
            headers=auth_headers(token),
        )
        assert resp.status_code == 200

    def test_student_cannot_cancel_other_student_appointment(self, client, student_user, student_user_2, counsellor_user, db):
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso
        s1, _ = student_user
        _, sp2 = student_user_2
        _, cp = counsellor_user

        apt = Appointment(
            student_id=sp2.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.CHAT,
            status=AppointmentStatus.PENDING,
            appointment_date="2027-02-01", appointment_time="13:00",
            duration_minutes=40, created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(apt)
        db.commit()

        token = get_token(client, s1.email, "Student@1234")
        resp = client.patch(f"/api/v1/appointments/{apt.id}/cancel", headers=auth_headers(token))
        assert resp.status_code == 403
