"""
Comprehensive end-to-end integration test covering all 18 WELLORA Phase 9 flows.
"""
from tests.conftest import auth_headers
from app.models.activity import Achievement
from app.models.counselling import CounsellingLocation
from app.models.resource import Resource, SelfHelpActivity, ResourceCategory, ResourceType, SelfHelpCategory, DifficultyLevel
from app.models.workshop import Workshop, WorkshopCategory, WorkshopMode, WorkshopStatus
from app.models.training import Training, TrainingCategory, TrainingLevel, TrainingStatus
from app.models.assessment import Assessment, AssessmentQuestion, AssessmentType
from app.utils.helpers import now_iso


def test_complete_e2e_user_flows(client, admin_user, counsellor_user, db):
    ts = now_iso()
    c_user, cp = counsellor_user

    # Seed supporting catalog records
    db.add(CounsellingLocation(
        name="Main Hub", building="Health Bldg", floor="Ground", room="101",
        phone="555-0100", email="hub@wellora.edu", hours="9-5",
        counsellor_names=c_user.name, is_active=True, created_at=ts, updated_at=ts,
    ))
    db.add(Resource(
        title="Stress Guide", description="Managing exam stress",
        category=ResourceCategory.STRESS, resource_type=ResourceType.GUIDE,
        author="WELLORA", read_time_minutes=5, tags=["stress"],
        published_at="2026-12-01", is_featured=True, is_active=True,
        created_at=ts, updated_at=ts,
    ))
    sh = SelfHelpActivity(
        title="Box Breathing", description="4-4-4-4 breathing",
        category=SelfHelpCategory.BREATHING, duration_minutes=5,
        difficulty=DifficultyLevel.EASY, instructions=["Inhale", "Hold", "Exhale"],
        benefits=["Calm"], tags=["breathing"], is_active=True,
        created_at=ts, updated_at=ts,
    )
    db.add(sh)
    ws = Workshop(
        title="Mindfulness 101", description="Intro workshop",
        facilitator=c_user.name, category=WorkshopCategory.MINDFULNESS,
        workshop_date="2026-12-25", workshop_time="10:00", duration_minutes=60,
        location="Room 201", mode=WorkshopMode.IN_PERSON, capacity=20,
        registered_count=0, status=WorkshopStatus.UPCOMING, tags=["mindfulness"],
        is_active=True, created_at=ts, updated_at=ts,
    )
    db.add(ws)
    tr = Training(
        title="Peer Support", description="Support training",
        category=TrainingCategory.PEER_SUPPORT, instructor=c_user.name,
        duration_hours=6, module_count=2, level=TrainingLevel.BEGINNER,
        enrolled_count=0, capacity=25, start_date="2026-12-01", end_date="2027-01-15",
        status=TrainingStatus.ACTIVE, tags=["peer"], is_active=True,
        created_at=ts, updated_at=ts,
    )
    db.add(tr)
    ass = Assessment(
        title="GAD-7 Quick", description="Anxiety check",
        assessment_type=AssessmentType.GAD7, estimated_minutes=3, is_active=True,
        created_at=ts, updated_at=ts,
    )
    db.add(ass)
    db.flush()
    q1 = AssessmentQuestion(
        assessment_id=ass.id, text="Feeling nervous?", order=0,
        options=[{"value": 0, "label": "Not at all"}, {"value": 1, "label": "Several days"}],
        created_at=ts,
    )
    db.add(q1)
    db.add(Achievement(
        title="First Step", description="First activity", icon="🌱",
        category="Milestone", trigger_type="total_activities", trigger_value=1,
        is_active=True, created_at=ts, updated_at=ts,
    ))
    db.commit()

    # 1. Student registration + login + refresh
    reg_resp = client.post("/api/v1/auth/register", json={
        "name": "E2E Student",
        "email": "e2estudent@wellora.edu",
        "password": "Password123",
        "confirm_password": "Password123",
        "student_id": "E2E202601",
        "department": "Computer Science",
        "year": "2nd Year",
        "agree_terms": True,
    })
    assert reg_resp.status_code == 201
    s_access = reg_resp.json()["access_token"]
    s_refresh = reg_resp.json()["refresh_token"]

    # Token refresh rotation
    ref_resp = client.post("/api/v1/auth/refresh", json={"refresh_token": s_refresh})
    assert ref_resp.status_code == 200
    s_access = ref_resp.json()["access_token"]
    s_refresh = ref_resp.json()["refresh_token"]

    # Old refresh token is revoked
    old_ref = client.post("/api/v1/auth/refresh", json={"refresh_token": reg_resp.json()["refresh_token"]})
    assert old_ref.status_code == 401

    # 2 & 3. Counsellor & Admin logins
    c_login = client.post("/api/v1/auth/login", json={
        "email": c_user.email, "password": "Counsel@1234", "role": "counsellor",
    })
    assert c_login.status_code == 200
    c_access = c_login.json()["access_token"]

    a_login = client.post("/api/v1/auth/login", json={
        "email": admin_user.email, "password": "Admin@1234", "role": "admin",
    })
    assert a_login.status_code == 200
    a_access = a_login.json()["access_token"]

    # 5. Protected routes / RBAC
    assert client.get("/api/v1/admin/dashboard", headers=auth_headers(s_access)).status_code == 403
    assert client.get("/api/v1/counsellors/dashboard", headers=auth_headers(s_access)).status_code == 403
    assert client.get("/api/v1/students/dashboard", headers=auth_headers(c_access)).status_code == 403

    # 6. Dashboard data loading + public catalog endpoints
    assert client.get("/api/v1/resources/?featured_only=true").status_code == 200
    assert client.get("/api/v1/counselling/locations").status_code == 200
    assert client.get("/api/v1/students/dashboard", headers=auth_headers(s_access)).status_code == 200
    assert client.get("/api/v1/counsellors/dashboard", headers=auth_headers(c_access)).status_code == 200
    assert client.get("/api/v1/admin/dashboard", headers=auth_headers(a_access)).status_code == 200

    # 7 & 8. Appointment booking + counsellor confirms & completes
    counsellors_list = client.get("/api/v1/counsellors/").json()
    profile_id = counsellors_list[0]["counsellor_profile_id"]
    book_resp = client.post(
        "/api/v1/appointments/",
        headers=auth_headers(s_access),
        json={"counsellor_id": profile_id, "appointment_type": "face-to-face", "date": "2026-12-20", "time": "10:00"},
    )
    assert book_resp.status_code == 201
    apt_id = book_resp.json()["id"]

    assert client.patch(
        f"/api/v1/appointments/{apt_id}/status",
        headers=auth_headers(c_access),
        json={"status": "confirmed"},
    ).status_code == 200
    assert client.patch(
        f"/api/v1/appointments/{apt_id}/status",
        headers=auth_headers(c_access),
        json={"status": "completed"},
    ).status_code == 200

    # 9. Chat messaging via WS ticket
    conv_resp = client.post(
        "/api/v1/chat/conversations",
        headers=auth_headers(s_access),
        json={"counsellor_id": profile_id},
    )
    assert conv_resp.status_code == 201
    conv_id = conv_resp.json()["id"]

    s_ticket = client.post(
        "/api/v1/chat/ws-ticket",
        headers=auth_headers(s_access),
        json={"conversation_id": conv_id},
    ).json()["ticket"]
    c_ticket = client.post(
        "/api/v1/chat/ws-ticket",
        headers=auth_headers(c_access),
        json={"conversation_id": conv_id},
    ).json()["ticket"]

    with client.websocket_connect(f"/api/v1/chat/ws/{conv_id}?ticket={s_ticket}") as s_ws:
        with client.websocket_connect(f"/api/v1/chat/ws/{conv_id}?ticket={c_ticket}") as c_ws:
            s_ws.send_json({"type": "message", "content": "Hello doctor"})
            s_frame = s_ws.receive_json()
            c_frame = c_ws.receive_json()
            assert s_frame["data"]["content"] == "Hello doctor"
            assert c_frame["data"]["content"] == "Hello doctor"

    # 10. Mood tracking + Assessment
    assert client.post(
        "/api/v1/mood/",
        headers=auth_headers(s_access),
        json={"date": "2026-12-12", "mood": 4, "notes": "Feeling steady"},
    ).status_code == 201
    assert len(client.get("/api/v1/mood/trend", headers=auth_headers(s_access)).json()) == 1
    assert client.post(
        f"/api/v1/assessments/{ass.id}/submit",
        headers=auth_headers(s_access),
        json={"answers": [{"question_id": q1.id, "value": 1}]},
    ).status_code == 201

    # 11. Workshop registration
    assert client.post(f"/api/v1/workshops/{ws.id}/register", headers=auth_headers(s_access)).status_code == 201

    # 12. Training enrolment + progress + certificate
    assert client.post(f"/api/v1/trainings/{tr.id}/enrol", headers=auth_headers(s_access)).status_code == 201
    prog_resp = client.patch(
        f"/api/v1/trainings/{tr.id}/progress",
        headers=auth_headers(s_access),
        json={"completed_modules": 2},
    )
    assert prog_resp.status_code == 200
    assert prog_resp.json()["certificate_id"] is not None

    # 13. Student self-help activity completion + achievements
    sh_resp = client.post(
        "/api/v1/activities/my/self-help",
        headers=auth_headers(s_access),
        json={"title": sh.title, "category": "breathing", "duration_minutes": 5, "related_id": str(sh.id)},
    )
    assert sh_resp.status_code == 201
    ach_resp = client.get("/api/v1/activities/my/achievements", headers=auth_headers(s_access))
    assert any(a["is_earned"] for a in ach_resp.json())

    # 14 & 15 & 17. Admin activity monitoring, analytics, CSV export
    admin_stats = client.get("/api/v1/activities/admin/stats", headers=auth_headers(a_access))
    assert admin_stats.status_code == 200
    assert admin_stats.json()["total_activities"] >= 4

    analytics = client.get("/api/v1/analytics/", headers=auth_headers(a_access))
    assert analytics.status_code == 200
    assert analytics.json()["dashboard_stats"]["total_students"] >= 1

    csv_resp = client.get("/api/v1/activities/admin/export-csv", headers=auth_headers(a_access))
    assert csv_resp.status_code == 200
    assert "Box Breathing" in csv_resp.text

    # 16. Notifications
    notifs = client.get("/api/v1/notifications/", headers=auth_headers(s_access))
    assert notifs.status_code == 200
    assert notifs.json()["total"] >= 1
    assert client.patch("/api/v1/notifications/mark-all-read", headers=auth_headers(s_access)).status_code == 200

    # 18. Profile updates
    assert client.patch(
        "/api/v1/students/profile",
        headers=auth_headers(s_access),
        json={"name": "E2E Updated Student", "phone": "+15559998888"},
    ).status_code == 200
    assert client.patch(
        "/api/v1/students/notification-preferences",
        headers=auth_headers(s_access),
        json={"email": True},
    ).status_code == 200
    assert client.patch(
        "/api/v1/counsellors/profile",
        headers=auth_headers(c_access),
        json={"availability_status": "busy"},
    ).status_code == 200

    # 4. Logout
    assert client.post("/api/v1/auth/logout", json={"refresh_token": s_refresh}).status_code == 200
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": s_refresh}).status_code == 401
