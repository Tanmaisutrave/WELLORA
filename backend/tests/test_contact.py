"""
Tests for public contact enquiry submission, rate limiting, and admin management.
"""
import pytest
from sqlalchemy import select
from tests.conftest import get_token, auth_headers
from app.core.rate_limit import limiter
from app.models.audit import AuditLog


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    limiter._storage.reset()
    yield
    limiter._storage.reset()


VALID_PAYLOAD = {
    "name": "Alex Morgan",
    "email": "alex.morgan@university.edu",
    "phone": "+1 555 234 5678",
    "subject": "general",
    "message": "Hello WELLORA team, I would like to ask about upcoming stress management workshops.",
}


class TestPublicContact:
    def test_public_submit_success_and_sanitization(self, client, admin_user):
        payload = {
            **VALID_PAYLOAD,
            "name": "<b>Alex Morgan</b>",
            "message": "Hello <script>alert(1)</script> team, I would like info about campus workshops.",
        }
        resp = client.post("/api/v1/contact/", json=payload)
        assert resp.status_code == 201
        data = resp.json()
        assert data["status"] == "new"
        assert "id" in data

        # Verify stored record was sanitized via admin detail endpoint
        token = get_token(client, admin_user.email, "Admin@1234", role="admin")
        detail = client.get(f"/api/v1/contact/admin/{data['id']}", headers=auth_headers(token))
        assert detail.status_code == 200
        assert detail.json()["name"] == "Alex Morgan"
        assert "<script>" not in detail.json()["message"]

    def test_invalid_email_rejected(self, client):
        resp = client.post("/api/v1/contact/", json={**VALID_PAYLOAD, "email": "invalid-email"})
        assert resp.status_code == 422

    def test_missing_required_fields_rejected(self, client):
        resp = client.post("/api/v1/contact/", json={"name": "Alex"})
        assert resp.status_code == 422

    def test_excessively_long_message_rejected(self, client):
        resp = client.post("/api/v1/contact/", json={**VALID_PAYLOAD, "message": "x" * 2001})
        assert resp.status_code == 422

    def test_short_or_whitespace_message_rejected(self, client):
        resp = client.post("/api/v1/contact/", json={**VALID_PAYLOAD, "message": "   too short   "})
        assert resp.status_code == 422

    def test_rate_limiting_enforced(self, client):
        for i in range(5):
            r = client.post("/api/v1/contact/", json={**VALID_PAYLOAD, "email": f"u{i}@wellora.edu"})
            assert r.status_code == 201
        r6 = client.post("/api/v1/contact/", json={**VALID_PAYLOAD, "email": "u6@wellora.edu"})
        assert r6.status_code == 429


class TestAdminContactManagement:
    def test_unauthorized_admin_access_blocked(self, client, student_user, counsellor_user):
        s_user, _ = student_user
        c_user, _ = counsellor_user

        assert client.get("/api/v1/contact/admin").status_code == 401

        s_token = get_token(client, s_user.email, "Student@1234", role="student")
        assert client.get("/api/v1/contact/admin", headers=auth_headers(s_token)).status_code == 403

        c_token = get_token(client, c_user.email, "Counsel@1234", role="counsellor")
        assert client.get("/api/v1/contact/admin", headers=auth_headers(c_token)).status_code == 403
        assert client.patch(
            "/api/v1/contact/admin/1",
            headers=auth_headers(c_token),
            json={"status": "resolved"},
        ).status_code == 403

    def test_admin_list_filter_update_and_audit_log(self, client, admin_user, db):
        sub = client.post("/api/v1/contact/", json=VALID_PAYLOAD)
        assert sub.status_code == 201
        enquiry_id = sub.json()["id"]

        a_token = get_token(client, admin_user.email, "Admin@1234", role="admin")

        # List all
        list_resp = client.get("/api/v1/contact/admin", headers=auth_headers(a_token))
        assert list_resp.status_code == 200
        assert list_resp.json()["total"] >= 1
        assert list_resp.json()["counts"]["new"] >= 1

        # Filter by status=resolved -> should not contain the new enquiry
        res_filter = client.get(
            "/api/v1/contact/admin?status_filter=resolved",
            headers=auth_headers(a_token),
        )
        assert res_filter.status_code == 200
        assert all(i["id"] != enquiry_id for i in res_filter.json()["items"])

        # Update status and add admin_response
        upd = client.patch(
            f"/api/v1/contact/admin/{enquiry_id}",
            headers=auth_headers(a_token),
            json={
                "status": "resolved",
                "admin_response": "Replied with workshop registration link.",
            },
        )
        assert upd.status_code == 200
        assert upd.json()["status"] == "resolved"
        assert upd.json()["admin_response"] == "Replied with workshop registration link."
        assert upd.json()["responded_by_id"] == admin_user.id

        # Verify audit log written without exposing message or visitor email
        audit = db.execute(
            select(AuditLog)
            .where(
                AuditLog.action == "contact_enquiry_updated",
                AuditLog.resource_id == str(enquiry_id),
            )
            .order_by(AuditLog.id.desc())
        ).scalar_one_or_none()
        assert audit is not None
        assert audit.detail["from_status"] == "new"
        assert audit.detail["to_status"] == "resolved"
        assert VALID_PAYLOAD["message"] not in str(audit.detail)
        assert VALID_PAYLOAD["email"] not in str(audit.detail)
