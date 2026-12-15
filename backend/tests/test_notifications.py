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
