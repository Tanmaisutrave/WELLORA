"""
Tests for authentication, registration, and role-based access control.
"""
from tests.conftest import get_token, auth_headers


class TestRegistration:
    def test_register_new_student(self, client):
        resp = client.post("/api/v1/auth/register", json={
            "name": "New Student",
            "email": "newstudent@wellora.edu",
            "password": "Password@1",
            "confirm_password": "Password@1",
            "student_id": "NEW001",
            "department": "Engineering",
            "year": "1st Year",
            "agree_terms": True,
        })
        assert resp.status_code == 201
        data = resp.json()
        assert "access_token" in data
        assert data["role"] == "student"

    def test_register_duplicate_email(self, client, student_user):
        user, _ = student_user
        resp = client.post("/api/v1/auth/register", json={
            "name": "Dup", "email": user.email,
            "password": "Password@1", "confirm_password": "Password@1",
            "student_id": "DUP001", "department": "Law",
            "year": "1st Year", "agree_terms": True,
        })
        assert resp.status_code == 400
        assert "already registered" in resp.json()["detail"].lower()

    def test_register_duplicate_student_id(self, client, student_user):
        _, sp = student_user
        resp = client.post("/api/v1/auth/register", json={
            "name": "Dup ID", "email": "dupid@wellora.edu",
            "password": "Password@1", "confirm_password": "Password@1",
            "student_id": sp.student_number, "department": "Law",
            "year": "1st Year", "agree_terms": True,
        })
        assert resp.status_code == 400
        assert "student id" in resp.json()["detail"].lower()

    def test_register_weak_password(self, client):
        resp = client.post("/api/v1/auth/register", json={
            "name": "Weak", "email": "weak@wellora.edu",
            "password": "short", "confirm_password": "short",
            "student_id": "W001", "department": "Law",
            "year": "1st Year", "agree_terms": True,
        })
        assert resp.status_code == 422

    def test_register_mismatched_passwords(self, client):
        resp = client.post("/api/v1/auth/register", json={
            "name": "Mismatch", "email": "mm@wellora.edu",
            "password": "Password@1", "confirm_password": "Different@1",
            "student_id": "MM001", "department": "Arts",
            "year": "1st Year", "agree_terms": True,
        })
        assert resp.status_code == 422


class TestLogin:
    def test_student_login(self, client, student_user):
        user, _ = student_user
        resp = client.post("/api/v1/auth/login", json={
            "email": user.email, "password": "Student@1234"
        })
        assert resp.status_code == 200
        data = resp.json()
        assert data["role"] == "student"
        assert "access_token" in data
        assert "refresh_token" in data

    def test_wrong_password(self, client, student_user):
        user, _ = student_user
        resp = client.post("/api/v1/auth/login", json={
            "email": user.email, "password": "WRONG"
        })
        assert resp.status_code == 401

    def test_wrong_role_hint(self, client, student_user):
        user, _ = student_user
        resp = client.post("/api/v1/auth/login", json={
            "email": user.email, "password": "Student@1234",
            "role": "admin",
        })
        assert resp.status_code == 403

    def test_inactive_user(self, client, db, student_user):
        user, _ = student_user
        user.is_active = False
        db.commit()
        resp = client.post("/api/v1/auth/login", json={
            "email": user.email, "password": "Student@1234"
        })
        assert resp.status_code == 403

    def test_get_me(self, client, student_user):
        user, _ = student_user
        token = get_token(client, user.email, "Student@1234")
        resp = client.get("/api/v1/auth/me", headers=auth_headers(token))
        assert resp.status_code == 200
        assert resp.json()["email"] == user.email

    def test_logout(self, client, student_user):
        user, _ = student_user
        resp = client.post("/api/v1/auth/login", json={
            "email": user.email, "password": "Student@1234"
        })
        refresh_token = resp.json()["refresh_token"]
        resp = client.post("/api/v1/auth/logout", json={"refresh_token": refresh_token})
        assert resp.status_code == 200
        # After logout, refresh should fail
        resp = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
        assert resp.status_code == 401


class TestRoleProtection:
    def test_student_cannot_access_admin(self, client, student_user):
        user, _ = student_user
        token = get_token(client, user.email, "Student@1234")
        resp = client.get("/api/v1/admin/dashboard", headers=auth_headers(token))
        assert resp.status_code == 403

    def test_student_cannot_access_counsellor_sessions(self, client, student_user):
        user, _ = student_user
        token = get_token(client, user.email, "Student@1234")
        resp = client.get("/api/v1/counsellors/sessions", headers=auth_headers(token))
        assert resp.status_code == 403

    def test_counsellor_cannot_access_admin(self, client, counsellor_user):
        user, _ = counsellor_user
        token = get_token(client, user.email, "Counsel@1234")
        resp = client.get("/api/v1/admin/dashboard", headers=auth_headers(token))
        assert resp.status_code == 403

    def test_admin_can_access_admin_dashboard(self, client, admin_user):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/admin/dashboard", headers=auth_headers(token))
        assert resp.status_code == 200

    def test_unauthenticated_blocked(self, client):
        resp = client.get("/api/v1/students/profile")
        assert resp.status_code == 401
