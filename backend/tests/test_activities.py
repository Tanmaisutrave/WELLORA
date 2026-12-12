"""
Tests for activity tracking, permissions, and admin monitoring.
"""
from tests.conftest import get_token, auth_headers
from app.models.activity import StudentActivity, ActivityType, ActivityStatus
from app.utils.helpers import now_iso


class TestStudentActivities:
    def test_student_views_own_activities(self, client, student_user, db):
        s_user, sp = student_user
        activity = StudentActivity(
            student_id=sp.id,
            title="Test Activity",
            activity_type=ActivityType.SELF_HELP,
            category="Self-Help",
            status=ActivityStatus.PENDING,
            activity_date="2026-12-01",
            is_self_reported=True,
            points_earned=5,
            created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(activity)
        db.commit()

        token = get_token(client, s_user.email, "Student@1234")
        resp = client.get("/api/v1/activities/my", headers=auth_headers(token))
        assert resp.status_code == 200
        assert resp.json()["total"] >= 1

    def test_student_self_complete_activity(self, client, student_user, db):
        s_user, sp = student_user
        activity = StudentActivity(
            student_id=sp.id,
            title="Self-Help Activity",
            activity_type=ActivityType.SELF_HELP,
            category="Self-Help",
            status=ActivityStatus.PENDING,
            activity_date="2026-12-01",
            is_self_reported=True,
            points_earned=5,
            created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(activity)
        db.commit()

        token = get_token(client, s_user.email, "Student@1234")
        resp = client.patch(
            f"/api/v1/activities/my/{activity.id}/complete",
            headers=auth_headers(token),
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "completed"

    def test_student_cannot_complete_verified_activity(self, client, student_user, db):
        """Appointment activities require counsellor verification."""
        s_user, sp = student_user
        activity = StudentActivity(
            student_id=sp.id,
            title="Appointment Activity",
            activity_type=ActivityType.APPOINTMENT,
            category="Counselling",
            status=ActivityStatus.PENDING,
            activity_date="2026-12-01",
            is_self_reported=False,  # requires verification
            points_earned=20,
            created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(activity)
        db.commit()

        token = get_token(client, s_user.email, "Student@1234")
        resp = client.patch(
            f"/api/v1/activities/my/{activity.id}/complete",
            headers=auth_headers(token),
        )
        assert resp.status_code == 403

    def test_student_cannot_see_other_student_activities(self, client, student_user, student_user_2, db):
        _, sp2 = student_user_2
        activity = StudentActivity(
            student_id=sp2.id,
            title="Private Activity",
            activity_type=ActivityType.SELF_HELP,
            category="Self-Help",
            status=ActivityStatus.COMPLETED,
            activity_date="2026-12-01",
            is_self_reported=True,
            points_earned=5,
            created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(activity)
        db.commit()

        s1, _ = student_user
        token = get_token(client, s1.email, "Student@1234")
        resp = client.get("/api/v1/activities/my", headers=auth_headers(token))
        assert resp.status_code == 200
        ids = [a["student_id"] for a in resp.json()["items"]]
        assert sp2.id not in ids

    def test_student_logs_self_help_activity_and_unlocks_achievement(self, client, student_user, db):
        from app.models.activity import Achievement
        ach = Achievement(
            title="First Step",
            description="Completed your first wellbeing activity",
            icon="🌱",
            category="Getting Started",
            trigger_type="total_activities",
            trigger_value=1,
            is_active=True,
            created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(ach)
        db.commit()

        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.post(
            "/api/v1/activities/my/self-help",
            headers=auth_headers(token),
            json={"title": "Box Breathing", "category": "breathing", "duration_minutes": 5, "related_id": "1"},
        )
        assert resp.status_code == 201
        assert resp.json()["status"] == "completed"
        assert resp.json()["is_self_reported"] is True

        ach_resp = client.get("/api/v1/activities/my/achievements", headers=auth_headers(token))
        assert ach_resp.status_code == 200
        assert any(a["title"] == "First Step" and a["is_earned"] for a in ach_resp.json())


class TestAdminActivities:
    def test_admin_views_all_activities(self, client, admin_user, db):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/activities/admin/list", headers=auth_headers(token))
        assert resp.status_code == 200

    def test_admin_stats_no_clinical_data(self, client, admin_user):
        """Admin stats should return category-level counts, not any clinical notes."""
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/activities/admin/stats", headers=auth_headers(token))
        assert resp.status_code == 200
        data = resp.json()
        # No clinical_notes key anywhere in the response
        assert "clinical_notes" not in str(data)
        assert "total_activities" in data

    def test_admin_csv_export(self, client, admin_user):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/activities/admin/export-csv", headers=auth_headers(token))
        assert resp.status_code == 200
        assert "text/csv" in resp.headers["content-type"]

    def test_student_cannot_access_admin_stats(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.get("/api/v1/activities/admin/stats", headers=auth_headers(token))
        assert resp.status_code == 403
