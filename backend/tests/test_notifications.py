"""
Tests for notification listing, unread counts, pagination, creation validation,
ownership isolation, mark-read/mark-all-read, and deletion.
"""
from app.models.notification import Notification, NotificationCategory
from tests.conftest import get_token, auth_headers


def _seed_notifications(db, user_id: int, count: int, *, unread_count: int, ts_prefix: str = "2026-12-15T10:00"):
    """Insert `count` notifications where the newest `unread_count` are unread."""
    items = []
    for i in range(count):
        is_unread = i >= (count - unread_count)
        n = Notification(
            user_id=user_id,
            title=f"Notification {i + 1}",
            message=f"Body {i + 1}",
            category=NotificationCategory.SYSTEM,
            is_read=not is_unread,
            action_url="/student/notifications",
            related_id=str(i + 1),
            created_at=f"{ts_prefix}:{i:02d}+00:00",
            updated_at="2026-12-14T08:00:00+00:00",
        )
        db.add(n)
        items.append(n)
    db.commit()
    for n in items:
        db.refresh(n)
    return items


class TestNotificationListingAndUnreadCount:
    def test_unread_count_accurate_across_multiple_pages(self, client, db, student_user):
        s_user, _ = student_user
        _seed_notifications(db, s_user.id, count=6, unread_count=4)
        token = get_token(client, s_user.email, "Student@1234")

        p1 = client.get("/api/v1/notifications/?page=1&page_size=2", headers=auth_headers(token))
        assert p1.status_code == 200
        d1 = p1.json()
        assert len(d1["items"]) == 2
        assert d1["total"] == 6
        assert d1["unread"] == 4

        p2 = client.get("/api/v1/notifications/?page=2&page_size=2", headers=auth_headers(token))
        assert p2.status_code == 200
        d2 = p2.json()
        assert len(d2["items"]) == 2
        assert d2["total"] == 6
        assert d2["unread"] == 4

        unread_only = client.get("/api/v1/notifications/?unread_only=true&page=1&page_size=2", headers=auth_headers(token))
        assert unread_only.status_code == 200
        du = unread_only.json()
        assert len(du["items"]) == 2
        assert du["total"] == 4
        assert du["unread"] == 4
        assert all(item["is_read"] is False for item in du["items"])

    def test_pagination_returns_distinct_ordered_records(self, client, db, student_user):
        s_user, _ = student_user
        # Insert rows with identical created_at to verify deterministic id DESC tie-breaker
        for i in range(5):
            db.add(Notification(
                user_id=s_user.id,
                title=f"SameTs {i + 1}",
                message="msg",
                category=NotificationCategory.APPOINTMENT,
                is_read=False,
                created_at="2026-12-15T12:00:00+00:00",
                updated_at="2026-12-15T12:00:00+00:00",
            ))
        db.commit()

        token = get_token(client, s_user.email, "Student@1234")
        p1 = client.get("/api/v1/notifications/?page=1&page_size=2", headers=auth_headers(token)).json()
        p2 = client.get("/api/v1/notifications/?page=2&page_size=2", headers=auth_headers(token)).json()
        p3 = client.get("/api/v1/notifications/?page=3&page_size=2", headers=auth_headers(token)).json()

        ids = [n["id"] for n in (p1["items"] + p2["items"] + p3["items"])]
        assert len(ids) == 5
        assert len(set(ids)) == 5
        assert ids == sorted(ids, reverse=True)

    def test_invalid_pagination_returns_422(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")

        assert client.get("/api/v1/notifications/?page=0", headers=auth_headers(token)).status_code == 422
        assert client.get("/api/v1/notifications/?page=-1", headers=auth_headers(token)).status_code == 422
        assert client.get("/api/v1/notifications/?page_size=0", headers=auth_headers(token)).status_code == 422
        assert client.get("/api/v1/notifications/?page_size=101", headers=auth_headers(token)).status_code == 422

    def test_unread_count_endpoint_and_isolation(self, client, db, student_user, student_user_2):
        s1, _ = student_user
        s2, _ = student_user_2
        _seed_notifications(db, s1.id, count=5, unread_count=3)
        _seed_notifications(db, s2.id, count=2, unread_count=1)

        assert client.get("/api/v1/notifications/unread-count").status_code == 401

        t1 = get_token(client, s1.email, "Student@1234")
        t2 = get_token(client, s2.email, "Student@1234")

        r1 = client.get("/api/v1/notifications/unread-count", headers=auth_headers(t1))
        assert r1.status_code == 200
        assert r1.json() == {"unread": 3}

        r2 = client.get("/api/v1/notifications/unread-count", headers=auth_headers(t2))
        assert r2.status_code == 200
        assert r2.json() == {"unread": 1}


class TestNotificationCreation:
    def test_admin_create_valid_notification(self, client, admin_user, student_user):
        s_user, _ = student_user
        adm_token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.post(
            "/api/v1/notifications/",
            headers=auth_headers(adm_token),
            json={
                "user_id": s_user.id,
                "title": "System Notice",
                "message": "Maintenance tonight.",
                "category": "system",
                "action_url": "/student/notifications",
                "related_id": "maint-1",
            },
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["user_id"] == s_user.id
        assert data["category"] == "system"
        assert data["is_read"] is False

    def test_invalid_category_returns_422(self, client, admin_user, student_user):
        s_user, _ = student_user
        adm_token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.post(
            "/api/v1/notifications/",
            headers=auth_headers(adm_token),
            json={
                "user_id": s_user.id,
                "title": "Bad Cat",
                "message": "Should fail validation",
                "category": "not_a_real_category",
            },
        )
        assert resp.status_code == 422
        assert "invalid notification category" in str(resp.json()["detail"]).lower()

    def test_nonexistent_user_id_returns_404(self, client, admin_user):
        adm_token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.post(
            "/api/v1/notifications/",
            headers=auth_headers(adm_token),
            json={
                "user_id": 999999,
                "title": "Missing User",
                "message": "Target user does not exist",
                "category": "system",
            },
        )
        assert resp.status_code == 404
        assert "user not found" in resp.json()["detail"].lower()

    def test_student_cannot_create_admin_notification(self, client, student_user, counsellor_user):
        s_user, _ = student_user
        c_user, _ = counsellor_user
        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        payload = {
            "user_id": s_user.id,
            "title": "Unauthorized",
            "message": "Should be forbidden",
            "category": "system",
        }
        assert client.post("/api/v1/notifications/", headers=auth_headers(s_token), json=payload).status_code == 403
        assert client.post("/api/v1/notifications/", headers=auth_headers(c_token), json=payload).status_code == 403


class TestNotificationMutationsAndCompatibility:
    def test_mark_read_and_ownership_protection(self, client, db, student_user, student_user_2):
        s1, _ = student_user
        s2, _ = student_user_2
        created = _seed_notifications(db, s1.id, count=2, unread_count=2)
        target_id = created[0].id

        t1 = get_token(client, s1.email, "Student@1234")
        t2 = get_token(client, s2.email, "Student@1234")

        # Non-owner cannot mark read or delete
        assert client.patch(f"/api/v1/notifications/{target_id}/read", headers=auth_headers(t2)).status_code == 404
        assert client.delete(f"/api/v1/notifications/{target_id}", headers=auth_headers(t2)).status_code == 404

        # Owner can mark read
        res_read = client.patch(f"/api/v1/notifications/{target_id}/read", headers=auth_headers(t1))
        assert res_read.status_code == 200
        assert res_read.json() == {"message": "Marked as read."}
        assert client.get("/api/v1/notifications/unread-count", headers=auth_headers(t1)).json() == {"unread": 1}

        # Owner can delete
        res_del = client.delete(f"/api/v1/notifications/{target_id}", headers=auth_headers(t1))
        assert res_del.status_code == 200
        assert res_del.json() == {"message": "Notification deleted."}

    def test_mark_all_read_updates_timestamps_for_owner_only(self, client, db, student_user, student_user_2):
        s1, _ = student_user
        s2, _ = student_user_2
        old_ts = "2026-12-14T08:00:00+00:00"
        s1_items = _seed_notifications(db, s1.id, count=3, unread_count=2)
        s2_items = _seed_notifications(db, s2.id, count=2, unread_count=2)

        t1 = get_token(client, s1.email, "Student@1234")
        resp = client.patch("/api/v1/notifications/mark-all-read", headers=auth_headers(t1))
        assert resp.status_code == 200
        assert resp.json() == {"message": "All notifications marked as read."}

        db.expire_all()
        refreshed_s1 = [db.get(Notification, item.id) for item in s1_items]
        # index 0 was already read; indices 1 and 2 were unread and should now have updated timestamps
        assert refreshed_s1[0].is_read is True
        assert refreshed_s1[0].updated_at == old_ts
        for n in refreshed_s1[1:]:
            assert n.is_read is True
            assert n.updated_at != old_ts

        # Other user's notifications remain untouched
        for item in s2_items:
            other = db.get(Notification, item.id)
            assert other.is_read is False
            assert other.updated_at == old_ts

        assert client.get("/api/v1/notifications/unread-count", headers=auth_headers(t1)).json() == {"unread": 0}


def _user_notifs(client, token: str) -> list[dict]:
    resp = client.get("/api/v1/notifications/", headers=auth_headers(token))
    assert resp.status_code == 200
    return resp.json()["items"]


class TestAppointmentNotificationTriggers:
    def test_booking_notifies_assigned_counsellor(self, client, student_user, counsellor_user):
        s_user, _ = student_user
        c_user, cp = counsellor_user
        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        resp = client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={
                "counsellor_id": cp.id,
                "appointment_type": "face-to-face",
                "date": "2027-03-10",
                "time": "10:00",
                "notes": "Need check-in",
            },
        )
        assert resp.status_code == 201
        apt_id = str(resp.json()["id"])

        c_notifs = _user_notifs(client, c_token)
        assert len(c_notifs) == 1
        assert c_notifs[0]["title"] == "New Appointment Request"
        assert s_user.name in c_notifs[0]["message"]
        assert "2027-03-10" in c_notifs[0]["message"]
        assert c_notifs[0]["action_url"] == "/counsellor/sessions"
        assert c_notifs[0]["related_id"] == apt_id
        assert _user_notifs(client, s_token) == []

    def test_counsellor_confirm_and_decline_notify_student(self, client, db, student_user, counsellor_user):
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso

        s_user, sp = student_user
        c_user, cp = counsellor_user
        ts = now_iso()

        apt_confirm = Appointment(
            student_id=sp.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.FACE_TO_FACE, status=AppointmentStatus.PENDING,
            appointment_date="2027-03-11", appointment_time="10:00", duration_minutes=50,
            created_at=ts, updated_at=ts,
        )
        apt_decline = Appointment(
            student_id=sp.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.CHAT, status=AppointmentStatus.PENDING,
            appointment_date="2027-03-12", appointment_time="11:00", duration_minutes=40,
            created_at=ts, updated_at=ts,
        )
        db.add_all([apt_confirm, apt_decline])
        db.commit()

        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        assert client.patch(
            f"/api/v1/appointments/{apt_confirm.id}/status",
            headers=auth_headers(c_token),
            json={"status": "confirmed"},
        ).status_code == 200

        assert client.patch(
            f"/api/v1/appointments/{apt_decline.id}/status",
            headers=auth_headers(c_token),
            json={"status": "cancelled"},
        ).status_code == 200

        s_notifs = _user_notifs(client, s_token)
        assert len(s_notifs) == 2
        titles = {n["title"] for n in s_notifs}
        assert titles == {"Appointment Confirmed", "Appointment Cancelled"}
        cancelled_n = next(n for n in s_notifs if n["title"] == "Appointment Cancelled")
        assert c_user.name in cancelled_n["message"]
        assert "2027-03-12" in cancelled_n["message"]
        assert "11:00" in cancelled_n["message"]
        assert cancelled_n["action_url"] == "/student/appointments"

    def test_admin_confirm_and_cancel_use_counsellor_name_and_handle_unassigned(
        self, client, db, admin_user, student_user, counsellor_user
    ):
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso

        s_user, sp = student_user
        c_user, cp = counsellor_user
        ts = now_iso()

        apt_assigned = Appointment(
            student_id=sp.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.FACE_TO_FACE, status=AppointmentStatus.PENDING,
            appointment_date="2027-03-15", appointment_time="10:00", duration_minutes=50,
            created_at=ts, updated_at=ts,
        )
        apt_unassigned = Appointment(
            student_id=sp.id, counsellor_id=None,
            appointment_type=AppointmentType.CHAT, status=AppointmentStatus.PENDING,
            appointment_date="2027-03-16", appointment_time="14:00", duration_minutes=40,
            created_at=ts, updated_at=ts,
        )
        db.add_all([apt_assigned, apt_unassigned])
        db.commit()

        adm_token = get_token(client, admin_user.email, "Admin@1234")
        s_token = get_token(client, s_user.email, "Student@1234")

        # Admin confirms assigned appointment -> message names counsellor, not admin
        assert client.patch(
            f"/api/v1/appointments/{apt_assigned.id}/status",
            headers=auth_headers(adm_token),
            json={"status": "confirmed"},
        ).status_code == 200

        # Admin cancels unassigned appointment via /cancel -> safe fallback wording
        assert client.patch(
            f"/api/v1/appointments/{apt_unassigned.id}/cancel",
            headers=auth_headers(adm_token),
        ).status_code == 200

        s_notifs = _user_notifs(client, s_token)
        assert len(s_notifs) == 2
        confirmed_n = next(n for n in s_notifs if n["title"] == "Appointment Confirmed")
        cancelled_n = next(n for n in s_notifs if n["title"] == "Appointment Cancelled")
        assert c_user.name in confirmed_n["message"]
        assert admin_user.name not in confirmed_n["message"]
        assert "your counsellor" in cancelled_n["message"]
        assert admin_user.name not in cancelled_n["message"]

    def test_student_cancel_and_reschedule_notify_counsellor_and_ignore_unchanged(
        self, client, db, student_user, counsellor_user
    ):
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso

        s_user, sp = student_user
        c_user, cp = counsellor_user
        ts = now_iso()

        apt = Appointment(
            student_id=sp.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.FACE_TO_FACE, status=AppointmentStatus.PENDING,
            appointment_date="2027-03-22", appointment_time="10:00", duration_minutes=50,
            created_at=ts, updated_at=ts,
        )
        db.add(apt)
        db.commit()

        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        # Rescheduling to same date/time creates no notification
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/reschedule",
            headers=auth_headers(s_token),
            json={"date": "2027-03-22", "time": "10:00"},
        ).status_code == 200
        assert _user_notifs(client, c_token) == []

        # Rescheduling to a new slot notifies counsellor
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/reschedule",
            headers=auth_headers(s_token),
            json={"date": "2027-03-23", "time": "14:00"},
        ).status_code == 200
        c_notifs = _user_notifs(client, c_token)
        assert len(c_notifs) == 1
        assert c_notifs[0]["title"] == "Appointment Rescheduled"
        assert "2027-03-23" in c_notifs[0]["message"]
        assert "14:00" in c_notifs[0]["message"]
        assert c_notifs[0]["action_url"] == "/counsellor/sessions"

        # Student cancels -> notifies counsellor once, never notifies student
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/cancel",
            headers=auth_headers(s_token),
        ).status_code == 200
        # Repeated cancel does not duplicate notification
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/cancel",
            headers=auth_headers(s_token),
        ).status_code == 200

        c_notifs = _user_notifs(client, c_token)
        assert len(c_notifs) == 2
        assert {n["title"] for n in c_notifs} == {"Appointment Rescheduled", "Appointment Cancelled"}
        assert _user_notifs(client, s_token) == []


class TestCounsellingNotificationTriggers:
    def test_counselling_request_creation_notifies_selected_counsellor_or_admin_only(
        self, client, admin_user, student_user, student_user_2, counsellor_user
    ):
        s1, _ = student_user
        s2, _ = student_user_2
        c_user, cp = counsellor_user

        s1_token = get_token(client, s1.email, "Student@1234")
        s2_token = get_token(client, s2.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")
        adm_token = get_token(client, admin_user.email, "Admin@1234")

        # 1. Explicit counsellor selected -> notifies that counsellor
        r1 = client.post(
            "/api/v1/counselling/requests",
            headers=auth_headers(s1_token),
            json={"request_type": "live", "reason": "Exam stress", "is_urgent": True, "counsellor_id": cp.id},
        )
        assert r1.status_code == 201
        c_notifs = _user_notifs(client, c_token)
        assert len(c_notifs) == 1
        assert c_notifs[0]["title"] == "Urgent Counselling Request"
        assert s1.name in c_notifs[0]["message"]
        assert _user_notifs(client, s2_token) == []

        # 2. Unassigned request -> notifies admin (never students or unrelated broadcast)
        r2 = client.post(
            "/api/v1/counselling/requests",
            headers=auth_headers(s1_token),
            json={"request_type": "chat", "reason": "General support", "is_urgent": False},
        )
        assert r2.status_code == 201
        adm_notifs = _user_notifs(client, adm_token)
        assert len(adm_notifs) == 1
        assert adm_notifs[0]["title"] == "New Counselling Request"
        assert len(_user_notifs(client, c_token)) == 1
        assert _user_notifs(client, s1_token) == []
        assert _user_notifs(client, s2_token) == []

    def test_counselling_assign_and_cancel_notify_counterparts(
        self, client, db, student_user, counsellor_user
    ):
        from app.models.counselling import CounsellingRequest, RequestType, RequestStatus
        from app.utils.helpers import now_iso

        s_user, sp = student_user
        c_user, cp = counsellor_user
        ts = now_iso()

        req_assign = CounsellingRequest(
            student_id=sp.id, counsellor_id=None,
            request_type=RequestType.LIVE, status=RequestStatus.PENDING,
            reason="Need support", created_at=ts, updated_at=ts,
        )
        req_stu_cancel = CounsellingRequest(
            student_id=sp.id, counsellor_id=cp.id,
            request_type=RequestType.CHAT, status=RequestStatus.ASSIGNED,
            reason="Follow up", created_at=ts, updated_at=ts,
        )
        req_cou_cancel = CounsellingRequest(
            student_id=sp.id, counsellor_id=cp.id,
            request_type=RequestType.FACE_TO_FACE, status=RequestStatus.ASSIGNED,
            reason="In person", created_at=ts, updated_at=ts,
        )
        db.add_all([req_assign, req_stu_cancel, req_cou_cancel])
        db.commit()

        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        # Counsellor assigns -> student notified (repeated identical assign does not duplicate)
        assert client.patch(
            f"/api/v1/counselling/requests/{req_assign.id}/assign",
            headers=auth_headers(c_token),
            json={"counsellor_id": cp.id},
        ).status_code == 200
        assert client.patch(
            f"/api/v1/counselling/requests/{req_assign.id}/assign",
            headers=auth_headers(c_token),
            json={"counsellor_id": cp.id},
        ).status_code == 200

        # Student cancels -> counsellor notified
        assert client.patch(
            f"/api/v1/counselling/requests/{req_stu_cancel.id}/cancel",
            headers=auth_headers(s_token),
        ).status_code == 200

        # Counsellor cancels -> student notified (repeated cancel does not duplicate)
        assert client.patch(
            f"/api/v1/counselling/requests/{req_cou_cancel.id}/cancel",
            headers=auth_headers(c_token),
        ).status_code == 200
        assert client.patch(
            f"/api/v1/counselling/requests/{req_cou_cancel.id}/cancel",
            headers=auth_headers(c_token),
        ).status_code == 200

        s_notifs = _user_notifs(client, s_token)
        c_notifs = _user_notifs(client, c_token)
        assert len(s_notifs) == 2
        assert {n["title"] for n in s_notifs} == {"Counselling Request Assigned", "Counselling Request Cancelled"}
        assign_n = next(n for n in s_notifs if n["title"] == "Counselling Request Assigned")
        assert c_user.name in assign_n["message"]

        assert len(c_notifs) == 1
        assert c_notifs[0]["title"] == "Counselling Request Cancelled"
        assert s_user.name in c_notifs[0]["message"]

    def test_counselling_session_status_changes_notify_student_and_skip_unchanged(
        self, client, db, student_user, counsellor_user
    ):
        from app.models.counselling import CounsellingRequest, CounsellingSession, RequestType, RequestStatus, SessionStatus
        from app.utils.helpers import now_iso

        s_user, sp = student_user
        c_user, cp = counsellor_user
        ts = now_iso()

        req = CounsellingRequest(
            student_id=sp.id, counsellor_id=cp.id,
            request_type=RequestType.LIVE, status=RequestStatus.ACTIVE,
            created_at=ts, updated_at=ts,
        )
        db.add(req)
        db.flush()
        sess = CounsellingSession(
            request_id=req.id, counsellor_id=cp.id,
            status=SessionStatus.SCHEDULED, session_date="2027-03-25",
            duration_minutes=50, created_at=ts, updated_at=ts,
        )
        db.add(sess)
        db.commit()

        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        # Unchanged status ("scheduled" -> "scheduled") creates no notification
        assert client.patch(
            f"/api/v1/counselling/sessions/{sess.id}/status",
            headers=auth_headers(c_token),
            json={"status": "scheduled"},
        ).status_code == 200
        assert _user_notifs(client, s_token) == []

        # Transition to in_progress and then completed notifies student twice
        assert client.patch(
            f"/api/v1/counselling/sessions/{sess.id}/status",
            headers=auth_headers(c_token),
            json={"status": "in_progress"},
        ).status_code == 200
        assert client.patch(
            f"/api/v1/counselling/sessions/{sess.id}/status",
            headers=auth_headers(c_token),
            json={"status": "completed"},
        ).status_code == 200

        s_notifs = _user_notifs(client, s_token)
        assert len(s_notifs) == 2
        assert {n["title"] for n in s_notifs} == {
            "Counselling Session Started",
            "Counselling Session Completed",
        }
        assert all(c_user.name in n["message"] for n in s_notifs)
        assert all(n["action_url"] == "/student/appointments" for n in s_notifs)


class TestNotificationSafetyAndAuthorization:
    def test_unchanged_appointment_status_and_failed_ops_create_no_notifications(
        self, client, db, student_user, student_user_2, counsellor_user
    ):
        from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
        from app.utils.helpers import now_iso

        s1, sp1 = student_user
        s2, _ = student_user_2
        c_user, cp = counsellor_user
        ts = now_iso()

        apt = Appointment(
            student_id=sp1.id, counsellor_id=cp.id,
            appointment_type=AppointmentType.FACE_TO_FACE, status=AppointmentStatus.CONFIRMED,
            appointment_date="2027-03-28", appointment_time="10:00", duration_minutes=50,
            created_at=ts, updated_at=ts,
        )
        db.add(apt)
        db.commit()

        s1_token = get_token(client, s1.email, "Student@1234")
        s2_token = get_token(client, s2.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        # 1. Unchanged appointment status creates no notification
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/status",
            headers=auth_headers(c_token),
            json={"status": "confirmed"},
        ).status_code == 200

        # 2. Failed booking (past date) leaves no notification
        assert client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s1_token),
            json={
                "counsellor_id": cp.id,
                "appointment_type": "face-to-face",
                "date": "2020-01-01",
                "time": "10:00",
            },
        ).status_code in (400, 409)

        # 3. Failed invalid status update leaves no notification
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/status",
            headers=auth_headers(c_token),
            json={"status": "bogus_status"},
        ).status_code == 400

        # 4. Unauthorized operations remain blocked and leave no notifications
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/status",
            headers=auth_headers(s1_token),
            json={"status": "cancelled"},
        ).status_code == 403
        assert client.patch(
            f"/api/v1/appointments/{apt.id}/cancel",
            headers=auth_headers(s2_token),
        ).status_code == 403
        assert client.post(
            "/api/v1/counselling/requests",
            headers=auth_headers(c_token),
            json={"request_type": "live"},
        ).status_code == 403
        assert client.post(
            "/api/v1/counselling/requests",
            headers=auth_headers(s1_token),
            json={"request_type": "live", "counsellor_id": 999999},
        ).status_code == 404

        assert _user_notifs(client, s1_token) == []
        assert _user_notifs(client, c_token) == []
        assert db.query(Notification).count() == 0


class TestWorkshopNotificationTriggers:
    def _create_workshop(self, db, *, capacity: int = 2, registered_count: int = 0) -> int:
        from app.models.workshop import Workshop, WorkshopCategory, WorkshopStatus, WorkshopMode
        from app.utils.helpers import now_iso

        ts = now_iso()
        w = Workshop(
            title="Resilience Workshop",
            description="Coping tools",
            facilitator="Dr. Mitchell",
            category=WorkshopCategory.RESILIENCE,
            workshop_date="2027-04-10",
            workshop_time="14:00",
            duration_minutes=90,
            location="Room 202",
            mode=WorkshopMode.IN_PERSON,
            capacity=capacity,
            registered_count=registered_count,
            status=WorkshopStatus.UPCOMING,
            is_active=True,
            created_at=ts,
            updated_at=ts,
        )
        db.add(w)
        db.commit()
        db.refresh(w)
        return w.id

    def test_workshop_registration_waitlist_and_fifo_promotion(
        self, client, db, student_user, student_user_2
    ):
        from app.core.security import hash_password
        from app.models.user import User, UserRole, StudentProfile
        from app.models.workshop import Workshop, WorkshopRegistration, RegistrationStatus
        from app.utils.helpers import now_iso

        s1, _ = student_user
        s2, sp2 = student_user_2
        ts = now_iso()

        # Third student on waitlist behind s2
        s3 = User(
            email="teststudent3@wellora.edu",
            password_hash=hash_password("Student@1234"),
            name="Test Student 3", role=UserRole.STUDENT,
            is_active=True, created_at=ts, updated_at=ts,
        )
        db.add(s3)
        db.flush()
        sp3 = StudentProfile(
            user_id=s3.id, student_number="TSTEST003",
            department="Law", year_of_study="3rd Year",
            created_at=ts, updated_at=ts,
        )
        db.add(sp3)
        db.commit()

        w_id = self._create_workshop(db, capacity=1, registered_count=0)

        t1 = get_token(client, s1.email, "Student@1234")
        t2 = get_token(client, s2.email, "Student@1234")
        t3 = get_token(client, s3.email, "Student@1234")

        # s1 registers -> confirmed seat
        r1 = client.post(f"/api/v1/workshops/{w_id}/register", headers=auth_headers(t1))
        assert r1.status_code == 201
        assert r1.json()["status"] == "registered"

        # Duplicate registration -> 409 and no duplicate notification
        assert client.post(f"/api/v1/workshops/{w_id}/register", headers=auth_headers(t1)).status_code == 409
        n1 = _user_notifs(client, t1)
        assert len(n1) == 1
        assert n1[0]["title"] == "Workshop Registration Confirmed"
        assert n1[0]["category"] == "workshop"

        # s2 and s3 join waitlist in order
        r2 = client.post(f"/api/v1/workshops/{w_id}/register", headers=auth_headers(t2))
        assert r2.status_code == 201
        assert r2.json()["status"] == "waitlisted"
        r3 = client.post(f"/api/v1/workshops/{w_id}/register", headers=auth_headers(t3))
        assert r3.status_code == 201
        assert r3.json()["status"] == "waitlisted"

        n2 = _user_notifs(client, t2)
        assert len(n2) == 1
        assert n2[0]["title"] == "Added to Workshop Waitlist"

        # s1 unregisters -> seat opens -> ONLY FIFO student s2 promoted, s3 remains waitlisted
        assert client.delete(f"/api/v1/workshops/{w_id}/register", headers=auth_headers(t1)).status_code == 200

        db.expire_all()
        w = db.get(Workshop, w_id)
        assert w.registered_count == 1
        reg_s2 = db.query(WorkshopRegistration).filter_by(workshop_id=w_id, student_id=sp2.id).one()
        reg_s3 = db.query(WorkshopRegistration).filter_by(workshop_id=w_id, student_id=sp3.id).one()
        assert reg_s2.status == RegistrationStatus.REGISTERED
        assert reg_s3.status == RegistrationStatus.WAITLISTED

        n2_after = _user_notifs(client, t2)
        assert len(n2_after) == 2
        assert n2_after[0]["title"] == "Workshop Seat Available – Confirmed"
        n3_after = _user_notifs(client, t3)
        assert len(n3_after) == 1
        assert n3_after[0]["title"] == "Added to Workshop Waitlist"

    def test_workshop_update_and_cancellation_notifications_and_dedup(
        self, client, db, admin_user, student_user, student_user_2
    ):
        w_id = self._create_workshop(db, capacity=1, registered_count=0)
        s1, _ = student_user
        s2, _ = student_user_2
        t1 = get_token(client, s1.email, "Student@1234")
        t2 = get_token(client, s2.email, "Student@1234")
        adm_t = get_token(client, admin_user.email, "Admin@1234")

        assert client.post(f"/api/v1/workshops/{w_id}/register", headers=auth_headers(t1)).status_code == 201
        assert client.post(f"/api/v1/workshops/{w_id}/register", headers=auth_headers(t2)).status_code == 201

        # Unchanged update creates no notification
        assert client.patch(
            f"/api/v1/workshops/{w_id}",
            headers=auth_headers(adm_t),
            json={"location": "Room 202"},
        ).status_code == 200
        assert len(_user_notifs(client, t1)) == 1
        assert len(_user_notifs(client, t2)) == 1

        # Meaningful detail change notifies both registered and waitlisted students
        assert client.patch(
            f"/api/v1/workshops/{w_id}",
            headers=auth_headers(adm_t),
            json={"location": "Auditorium B", "time": "15:30"},
        ).status_code == 200
        n1_upd = _user_notifs(client, t1)
        n2_upd = _user_notifs(client, t2)
        assert len(n1_upd) == 2
        assert n1_upd[0]["title"] == "Workshop Details Updated"
        assert "location" in n1_upd[0]["message"]
        assert len(n2_upd) == 2

        # Cancelling workshop notifies once; repeat cancel does not duplicate
        assert client.patch(
            f"/api/v1/workshops/{w_id}",
            headers=auth_headers(adm_t),
            json={"status": "cancelled"},
        ).status_code == 200
        assert client.patch(
            f"/api/v1/workshops/{w_id}",
            headers=auth_headers(adm_t),
            json={"status": "cancelled"},
        ).status_code == 200

        n1_can = _user_notifs(client, t1)
        assert len(n1_can) == 3
        assert sum(1 for n in n1_can if n["title"] == "Workshop Cancelled") == 1
        assert sum(1 for n in _user_notifs(client, t2) if n["title"] == "Workshop Cancelled") == 1


class TestTrainingNotificationTriggers:
    def _create_training(self, db, *, module_count: int = 3) -> int:
        from app.models.training import Training, TrainingCategory, TrainingLevel, TrainingStatus
        from app.utils.helpers import now_iso

        ts = now_iso()
        t = Training(
            title="Peer Support Essentials",
            description="Training modules",
            category=TrainingCategory.PEER_SUPPORT,
            instructor="Dr. Okafor",
            duration_hours=6,
            module_count=module_count,
            level=TrainingLevel.BEGINNER,
            enrolled_count=0,
            capacity=20,
            start_date="2027-01-10",
            end_date="2027-03-10",
            status=TrainingStatus.ACTIVE,
            is_active=True,
            created_at=ts,
            updated_at=ts,
        )
        db.add(t)
        db.commit()
        db.refresh(t)
        return t.id

    def test_training_enrol_module_completion_and_certificate_notifications_with_dedup(
        self, client, db, student_user
    ):
        s_user, _ = student_user
        t_id = self._create_training(db, module_count=3)
        token = get_token(client, s_user.email, "Student@1234")

        # 1. Enrol -> 1 enrollment notification (duplicate enrol -> 409, no extra notif)
        assert client.post(f"/api/v1/trainings/{t_id}/enrol", headers=auth_headers(token)).status_code == 201
        assert client.post(f"/api/v1/trainings/{t_id}/enrol", headers=auth_headers(token)).status_code == 409
        notifs = _user_notifs(client, token)
        assert [n["title"] for n in notifs] == ["Training Enrollment Confirmed"]
        assert notifs[0]["category"] == "training"

        # 2. Module 1/3 completed -> module notification; repeat 1/3 -> no duplicate
        assert client.patch(
            f"/api/v1/trainings/{t_id}/progress",
            headers=auth_headers(token),
            json={"completed_modules": 1},
        ).status_code == 200
        assert client.patch(
            f"/api/v1/trainings/{t_id}/progress",
            headers=auth_headers(token),
            json={"completed_modules": 1},
        ).status_code == 200
        notifs = _user_notifs(client, token)
        assert len(notifs) == 2
        assert any(n["title"] == "Training Module Completed" and "1 of 3" in n["message"] for n in notifs)

        # 3. Complete all 3/3 -> training completed + certificate available; repeat 3/3 -> no duplicates
        resp_done = client.patch(
            f"/api/v1/trainings/{t_id}/progress",
            headers=auth_headers(token),
            json={"completed_modules": 3},
        )
        assert resp_done.status_code == 200
        cert_id = resp_done.json()["certificate_id"]
        assert cert_id is not None

        assert client.patch(
            f"/api/v1/trainings/{t_id}/progress",
            headers=auth_headers(token),
            json={"completed_modules": 3},
        ).status_code == 200

        notifs = _user_notifs(client, token)
        titles = [n["title"] for n in notifs]
        assert titles.count("Training Enrollment Confirmed") == 1
        assert titles.count("Training Module Completed") == 1
        assert titles.count("Training Completed") == 1
        assert titles.count("Training Certificate Available") == 1
        cert_notif = next(n for n in notifs if n["title"] == "Training Certificate Available")
        assert cert_id in cert_notif["message"]


class TestAchievementNotificationTriggers:
    def test_automatic_achievement_unlock_notifies_once_without_duplicates(
        self, client, db, student_user
    ):
        from app.models.activity import Achievement
        from app.utils.helpers import now_iso

        s_user, sp = student_user
        ts = now_iso()
        ach = Achievement(
            title="First Step",
            description="Completed your first wellbeing activity",
            icon="🌱",
            category="Getting Started",
            trigger_type="total_activities",
            trigger_value=1,
            is_active=True,
            created_at=ts,
            updated_at=ts,
        )
        db.add(ach)
        db.commit()
        db.refresh(ach)

        token = get_token(client, s_user.email, "Student@1234")

        # First self-help activity unlocks the achievement and creates 1 notification
        r1 = client.post(
            "/api/v1/activities/my/self-help",
            headers=auth_headers(token),
            json={"title": "Box Breathing", "category": "Self-Help", "duration_minutes": 5, "related_id": "1"},
        )
        assert r1.status_code == 201

        # Second self-help activity re-evaluates achievements -> must NOT duplicate notification
        r2 = client.post(
            "/api/v1/activities/my/self-help",
            headers=auth_headers(token),
            json={"title": "Body Scan", "category": "Self-Help", "duration_minutes": 10, "related_id": "2"},
        )
        assert r2.status_code == 201

        # Direct re-evaluation inside same session also produces zero duplicate notifications
        from app.api.v1.endpoints.activities import evaluate_achievements
        evaluate_achievements(db, sp.id)
        db.commit()

        notifs = _user_notifs(client, token)
        assert len(notifs) == 1
        assert notifs[0]["title"] == "Achievement Unlocked: First Step"
        assert notifs[0]["category"] == "activity"
        assert notifs[0]["action_url"] == "/student/activities"
        assert notifs[0]["related_id"] == f"achievement:{ach.id}"


class TestNotificationPreferences:
    def test_disabled_in_app_preference_blocks_category_while_enabled_categories_work(
        self, client, db, student_user, counsellor_user
    ):
        from app.models.workshop import Workshop, WorkshopCategory, WorkshopStatus, WorkshopMode
        from app.utils.helpers import now_iso

        s_user, _ = student_user
        c_user, cp = counsellor_user
        ts = now_iso()

        w = Workshop(
            title="Mindful Break",
            description="Short session",
            facilitator="Dr. Mitchell",
            category=WorkshopCategory.MINDFULNESS,
            workshop_date="2027-04-20",
            workshop_time="11:00",
            duration_minutes=60,
            location="Room 101",
            mode=WorkshopMode.IN_PERSON,
            capacity=10,
            registered_count=0,
            status=WorkshopStatus.UPCOMING,
            is_active=True,
            created_at=ts,
            updated_at=ts,
        )
        db.add(w)
        db.commit()

        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")

        # Student disables workshop notifications, keeps appointments enabled; counsellor disables appointments
        assert client.patch(
            "/api/v1/students/notification-preferences",
            headers=auth_headers(s_token),
            json={"workshops": False, "appointments": True, "email": False},
        ).status_code == 200
        c_user.notif_appointments = False
        db.commit()

        # Student registers for workshop -> succeeds (201) but no workshop notification created
        assert client.post(f"/api/v1/workshops/{w.id}/register", headers=auth_headers(s_token)).status_code == 201
        assert _user_notifs(client, s_token) == []

        # Student books appointment -> counsellor opted out of appointments, so counsellor gets 0 notifications
        book_resp = client.post(
            "/api/v1/appointments/",
            headers=auth_headers(s_token),
            json={"counsellor_id": cp.id, "appointment_type": "face-to-face", "date": "2027-04-22", "time": "10:00"},
        )
        assert book_resp.status_code == 201
        apt_id = book_resp.json()["id"]
        assert _user_notifs(client, c_token) == []

        # Counsellor confirms appointment -> student has appointments enabled, so student gets notification
        assert client.patch(
            f"/api/v1/appointments/{apt_id}/status",
            headers=auth_headers(c_token),
            json={"status": "confirmed"},
        ).status_code == 200
        s_notifs = _user_notifs(client, s_token)
        assert len(s_notifs) == 1
        assert s_notifs[0]["title"] == "Appointment Confirmed"

    def test_missing_or_null_preference_defaults_to_enabled(self, db, student_user):
        from app.models.notification import NotificationCategory
        from app.models.user import User, UserRole
        from app.services.notification_service import (
            create_notification,
            is_in_app_notification_enabled,
        )

        # In-memory User with None preference value -> defaults to enabled (True)
        user_with_none = User(
            email="nullpref@wellora.edu",
            password_hash="x",
            name="Null Pref",
            role=UserRole.STUDENT,
            is_active=True,
            notif_workshops=None,
        )
        assert is_in_app_notification_enabled(user_with_none, NotificationCategory.WORKSHOP) is True

        # Persisted user: ACTIVITY has no notif_* column on User -> defaults to enabled
        s_user, _ = student_user
        n_act = create_notification(
            db,
            s_user.id,
            title="Activity Notice",
            message="Default enabled when unmapped",
            category=NotificationCategory.ACTIVITY,
        )
        db.commit()

        assert n_act is not None


