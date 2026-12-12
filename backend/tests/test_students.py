"""
Tests for student profile and dashboard endpoints.
"""
from tests.conftest import get_token, auth_headers


class TestStudentProfile:
    def test_get_profile(self, client, student_user):
        s_user, sp = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.get("/api/v1/students/profile", headers=auth_headers(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["email"] == s_user.email
        assert data["student_id"] == sp.student_number

    def test_update_profile(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.patch("/api/v1/students/profile", headers=auth_headers(token), json={
            "name": "Updated Name",
            "phone": "+1 555 999 0000",
        })
        assert resp.status_code == 200

    def test_student_dashboard(self, client, student_user):
        s_user, sp = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.get("/api/v1/students/dashboard", headers=auth_headers(token))
        assert resp.status_code == 200
        data = resp.json()
        assert "stats" in data
        assert "student" in data

    def test_admin_can_list_students(self, client, admin_user):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/students/", headers=auth_headers(token))
        assert resp.status_code == 200
        assert "items" in resp.json()

    def test_counsellor_cannot_list_students(self, client, counsellor_user):
        c_user, _ = counsellor_user
        token = get_token(client, c_user.email, "Counsel@1234")
        resp = client.get("/api/v1/students/", headers=auth_headers(token))
        assert resp.status_code == 403


class TestMoodTracking:
    def test_log_mood(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.post("/api/v1/mood/", headers=auth_headers(token), json={
            "date": "2027-01-01",
            "mood": 4,
            "notes": "Feeling good",
            "factors": ["exercise", "sleep"],
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["mood"] == 4
        assert data["label"] == "Good"

    def test_no_duplicate_mood_same_day(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        client.post("/api/v1/mood/", headers=auth_headers(token), json={
            "date": "2027-01-02", "mood": 3,
        })
        resp = client.post("/api/v1/mood/", headers=auth_headers(token), json={
            "date": "2027-01-02", "mood": 5,
        })
        assert resp.status_code == 409

    def test_mood_trend(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.get("/api/v1/mood/trend", headers=auth_headers(token))
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)
