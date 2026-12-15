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

