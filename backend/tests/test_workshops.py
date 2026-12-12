"""
Tests for workshop listing and registration.
"""
from tests.conftest import get_token, auth_headers
from app.models.workshop import Workshop, WorkshopCategory, WorkshopStatus, WorkshopMode
from app.utils.helpers import now_iso


def _create_workshop(db) -> Workshop:
    w = Workshop(
        title="Test Workshop",
        description="Test description",
        facilitator="Dr. Test",
        category=WorkshopCategory.MINDFULNESS,
        workshop_date="2027-02-01",
        workshop_time="10:00",
        duration_minutes=90,
        location="Room 101",
        mode=WorkshopMode.IN_PERSON,
        capacity=30,
        registered_count=5,
        status=WorkshopStatus.UPCOMING,
        is_active=True,
        created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(w)
    db.commit()
    db.refresh(w)
    return w


class TestWorkshops:
    def test_list_workshops(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.get("/api/v1/workshops/", headers=auth_headers(token))
        assert resp.status_code == 200
        assert "items" in resp.json()

    def test_student_register_workshop(self, client, student_user, db):
        s_user, sp = student_user
        w = _create_workshop(db)
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.post(f"/api/v1/workshops/{w.id}/register", headers=auth_headers(token))
        assert resp.status_code == 201
        assert resp.json()["status"] in ("registered", "waitlisted")

    def test_cannot_double_register(self, client, student_user, db):
        s_user, sp = student_user
        w = _create_workshop(db)
        token = get_token(client, s_user.email, "Student@1234")
        client.post(f"/api/v1/workshops/{w.id}/register", headers=auth_headers(token))
        resp = client.post(f"/api/v1/workshops/{w.id}/register", headers=auth_headers(token))
        assert resp.status_code == 409

    def test_unregister_workshop(self, client, student_user, db):
        s_user, _ = student_user
        w = _create_workshop(db)
        token = get_token(client, s_user.email, "Student@1234")
        client.post(f"/api/v1/workshops/{w.id}/register", headers=auth_headers(token))
        resp = client.delete(f"/api/v1/workshops/{w.id}/register", headers=auth_headers(token))
        assert resp.status_code == 200

    def test_admin_create_workshop(self, client, admin_user):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.post("/api/v1/workshops/", headers=auth_headers(token), json={
            "title": "New Admin Workshop",
            "facilitator": "Admin",
            "category": "mindfulness",
            "date": "2027-03-01",
            "time": "11:00",
            "duration_minutes": 60,
            "location": "Hall A",
            "mode": "in-person",
            "capacity": 40,
        })
        assert resp.status_code == 201

    def test_student_cannot_create_workshop(self, client, student_user):
        s_user, _ = student_user
        token = get_token(client, s_user.email, "Student@1234")
        resp = client.post("/api/v1/workshops/", headers=auth_headers(token), json={
            "title": "Fake", "facilitator": "X", "category": "mindfulness",
            "date": "2027-03-01", "time": "11:00", "duration_minutes": 60,
            "location": "X", "mode": "online", "capacity": 10,
        })
        assert resp.status_code == 403
