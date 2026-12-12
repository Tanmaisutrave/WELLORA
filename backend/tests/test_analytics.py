"""
Tests for analytics – database-driven aggregations, trends, date filtering, RBAC & privacy.
"""
from app.models.activity import ActivityCategory, ActivityStatus, ActivityType, StudentActivity
from app.models.appointment import Appointment, AppointmentStatus, AppointmentType
from app.models.assessment import Assessment, AssessmentResponse, AssessmentType
from app.models.counselling import CounsellingRequest, CounsellingSession, RequestStatus, RequestType, SessionStatus
from app.models.mood import MoodEntry
from app.models.training import (
    EnrollmentStatus,
    Training,
    TrainingEnrollment,
    TrainingLevel,
    TrainingProgress,
    TrainingStatus,
    TrainingCategory,
)
from app.models.workshop import (
    RegistrationStatus,
    Workshop,
    WorkshopAttendance,
    WorkshopCategory,
    WorkshopMode,
    WorkshopRegistration,
    WorkshopStatus,
)
from tests.conftest import NOW, auth_headers, get_token


class TestAnalytics:
    def test_admin_can_get_analytics(self, client, admin_user):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/analytics/", headers=auth_headers(token))
        assert resp.status_code == 200
        data = resp.json()
        for key in (
            "dashboard_stats",
            "monthly_engagement",
            "service_utilisation",
            "activity_by_category",
            "weekly_engagement_trend",
            "workshop_attendance",
            "training_progress",
            "wellbeing_domains",
            "counselling_metrics",
            "mood_trend",
        ):
            assert key in data, f"Missing key: {key}"

    def test_empty_dataset_returns_zeros_and_null_trends(self, client, admin_user):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/analytics/", headers=auth_headers(token))
        assert resp.status_code == 200
        data = resp.json()
        stats = data["dashboard_stats"]
        assert stats["total_students"] == 0
        assert stats["total_sessions"] == 0
        assert stats["workshop_participants"] == 0
        assert stats["training_enrollments"] == 0
        assert stats["avg_wellbeing_score"] == 0.0
        assert stats["trends"]["students"]["value"] is None
        assert stats["trends"]["sessions"]["value"] is None
        assert stats["trends"]["workshops"]["value"] is None
        assert stats["trends"]["wellbeing"]["value"] is None
        assert data["wellbeing_domains"] == []
        assert data["service_utilisation"] == []
        assert data["workshop_attendance"] == []
        assert data["training_progress"] == []

    def test_analytics_no_clinical_notes_or_pii(self, client, db, admin_user, student_user, counsellor_user):
        """Confirm analytics response contains no clinical notes, diagnoses, or student emails."""
        s_user, sp = student_user
        _, cp = counsellor_user
        appt = Appointment(
            student_id=sp.id,
            counsellor_id=cp.id,
            appointment_type=AppointmentType.FACE_TO_FACE,
            status=AppointmentStatus.COMPLETED,
            appointment_date="2026-06-10",
            appointment_time="10:00",
            duration_minutes=50,
            student_notes="SECRET_STUDENT_NOTE_XYZ",
            counsellor_notes="SECRET_COUNSELLOR_NOTE_XYZ",
            created_at=NOW,
            updated_at=NOW,
        )
        db.add(appt)
        db.flush()
        sess = CounsellingSession(
            appointment_id=appt.id,
            counsellor_id=cp.id,
            status=SessionStatus.COMPLETED,
            session_date="2026-06-10",
            duration_minutes=50,
            clinical_notes="HIGHLY_SENSITIVE_DIAGNOSIS_NOTE",
            created_at=NOW,
            updated_at=NOW,
        )
        mood = MoodEntry(
            student_id=sp.id,
            entry_date="2026-06-10",
            mood_level=4,
            mood_label="Good",
            notes="PRIVATE_MOOD_DIARY_TEXT",
            created_at=NOW,
            updated_at=NOW,
        )
        db.add_all([sess, mood])
        db.commit()

        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/analytics/", headers=auth_headers(token))
        assert resp.status_code == 200
        body = resp.text
        assert "clinical_notes" not in body
        assert "HIGHLY_SENSITIVE_DIAGNOSIS_NOTE" not in body
        assert "SECRET_STUDENT_NOTE_XYZ" not in body
        assert "SECRET_COUNSELLOR_NOTE_XYZ" not in body
        assert "PRIVATE_MOOD_DIARY_TEXT" not in body
        assert s_user.email not in body

    def test_unauthenticated_and_non_admin_rbac(self, client, student_user, counsellor_user):
        s_user, _ = student_user
        c_user, _ = counsellor_user

        assert client.get("/api/v1/analytics/").status_code == 401
        assert client.get("/api/v1/analytics/wellbeing-domains").status_code == 401

        s_token = get_token(client, s_user.email, "Student@1234")
        c_token = get_token(client, c_user.email, "Counsel@1234")
        for path in (
            "/api/v1/analytics/",
            "/api/v1/analytics/dashboard-stats",
            "/api/v1/analytics/monthly-engagement",
            "/api/v1/analytics/service-utilisation",
            "/api/v1/analytics/workshop-attendance",
            "/api/v1/analytics/training-progress",
            "/api/v1/analytics/wellbeing-domains",
        ):
            assert client.get(path, headers=auth_headers(s_token)).status_code == 403
            assert client.get(path, headers=auth_headers(c_token)).status_code == 403

    def test_dashboard_stats_shape(self, client, admin_user):
        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/analytics/dashboard-stats", headers=auth_headers(token))
        assert resp.status_code == 200
        data = resp.json()
        for key in (
            "total_students",
            "active_students",
            "total_counsellors",
            "total_sessions",
            "total_counselling_requests",
            "cancelled_appointments",
            "workshop_participants",
            "workshop_registrations",
            "workshop_attendance_count",
            "workshop_participation_rate",
            "training_enrollments",
            "completed_trainings",
            "avg_training_progress",
            "pending_requests",
            "avg_wellbeing_score",
            "trends",
        ):
            assert key in data, f"Missing key: {key}"

    def test_full_metrics_aggregation(self, client, db, admin_user, student_user, student_user_2, counsellor_user):
        _, sp1 = student_user
        _, sp2 = student_user_2
        sp1.wellbeing_score = 80.0
        sp2.wellbeing_score = 60.0
        _, cp = counsellor_user

        # Counselling requests & appointments
        db.add(CounsellingRequest(
            student_id=sp1.id, counsellor_id=cp.id, request_type=RequestType.CHAT,
            status=RequestStatus.ACTIVE, created_at="2026-05-05T10:00:00Z", updated_at=NOW,
        ))
        db.add(CounsellingRequest(
            student_id=sp2.id, request_type=RequestType.LIVE,
            status=RequestStatus.PENDING, created_at="2026-05-06T10:00:00Z", updated_at=NOW,
        ))
        db.add_all([
            Appointment(
                student_id=sp1.id, counsellor_id=cp.id,
                appointment_type=AppointmentType.FACE_TO_FACE,
                status=AppointmentStatus.COMPLETED,
                appointment_date="2026-05-10", appointment_time="09:00",
                created_at=NOW, updated_at=NOW,
            ),
            Appointment(
                student_id=sp2.id, counsellor_id=cp.id,
                appointment_type=AppointmentType.CHAT,
                status=AppointmentStatus.CONFIRMED,
                appointment_date="2026-05-12", appointment_time="11:00",
                created_at=NOW, updated_at=NOW,
            ),
            Appointment(
                student_id=sp2.id, counsellor_id=cp.id,
                appointment_type=AppointmentType.LIVE,
                status=AppointmentStatus.CANCELLED,
                appointment_date="2026-05-15", appointment_time="14:00",
                created_at=NOW, updated_at=NOW,
            ),
        ])

        # Workshop: 2 registered, 1 attended -> 50% participation rate
        ws = Workshop(
            title="Stress Resilience 101", facilitator="Dr. Test",
            category=WorkshopCategory.STRESS_MANAGEMENT,
            workshop_date="2026-05-20", workshop_time="15:00", duration_minutes=60,
            location="Room A", mode=WorkshopMode.IN_PERSON, capacity=20,
            status=WorkshopStatus.COMPLETED, is_active=True,
            created_at=NOW, updated_at=NOW,
        )
        db.add(ws)
        db.flush()
        db.add_all([
            WorkshopRegistration(
                workshop_id=ws.id, student_id=sp1.id,
                status=RegistrationStatus.ATTENDED, registered_at="2026-05-18T09:00:00Z",
                created_at=NOW, updated_at=NOW,
            ),
            WorkshopRegistration(
                workshop_id=ws.id, student_id=sp2.id,
                status=RegistrationStatus.REGISTERED, registered_at="2026-05-18T10:00:00Z",
                created_at=NOW, updated_at=NOW,
            ),
            WorkshopAttendance(
                workshop_id=ws.id, student_id=sp1.id, attended=True,
                marked_at="2026-05-20T16:00:00Z", created_at=NOW, updated_at=NOW,
            ),
            WorkshopAttendance(
                workshop_id=ws.id, student_id=sp2.id, attended=False,
                marked_at="2026-05-20T16:00:00Z", created_at=NOW, updated_at=NOW,
            ),
        ])

        # Training: 2 enrolled, 1 completed (100%), 1 in-progress (50%) -> avg 75%
        tr = Training(
            title="Peer Mental Health", category=TrainingCategory.PEER_SUPPORT,
            instructor="Prof. Lee", duration_hours=4, module_count=4,
            level=TrainingLevel.BEGINNER, capacity=50,
            start_date="2026-05-01", end_date="2026-05-30",
            status=TrainingStatus.ACTIVE, is_active=True,
            created_at=NOW, updated_at=NOW,
        )
        db.add(tr)
        db.flush()
        db.add_all([
            TrainingEnrollment(
                training_id=tr.id, student_id=sp1.id, status=EnrollmentStatus.COMPLETED,
                enrolled_date="2026-05-02", completed_date="2026-05-25",
                created_at=NOW, updated_at=NOW,
            ),
            TrainingEnrollment(
                training_id=tr.id, student_id=sp2.id, status=EnrollmentStatus.IN_PROGRESS,
                enrolled_date="2026-05-03", created_at=NOW, updated_at=NOW,
            ),
            TrainingProgress(
                training_id=tr.id, student_id=sp1.id, completed_modules=4, total_modules=4,
                created_at=NOW, updated_at=NOW,
            ),
            TrainingProgress(
                training_id=tr.id, student_id=sp2.id, completed_modules=2, total_modules=4,
                created_at=NOW, updated_at=NOW,
            ),
        ])

        # Activities (1 self-help completed, 1 wellbeing pending)
        db.add_all([
            StudentActivity(
                student_id=sp1.id, title="Breathing Exercise",
                activity_type=ActivityType.SELF_HELP, category=ActivityCategory.SELF_HELP.value,
                status=ActivityStatus.COMPLETED, activity_date="2026-05-11",
                created_at=NOW, updated_at=NOW,
            ),
            StudentActivity(
                student_id=sp2.id, title="Sleep Module",
                activity_type=ActivityType.SELF_HELP, category=ActivityCategory.WELLBEING.value,
                status=ActivityStatus.PENDING, activity_date="2026-05-11",
                created_at=NOW, updated_at=NOW,
            ),
        ])

        # Assessments & Mood
        phq = Assessment(title="PHQ-9", assessment_type=AssessmentType.PHQ9, is_active=True)
        gad = Assessment(title="GAD-7", assessment_type=AssessmentType.GAD7, is_active=True)
        db.add_all([phq, gad])
        db.flush()
        db.add_all([
            AssessmentResponse(
                assessment_id=phq.id, student_id=sp1.id, score=9.0, max_score=27.0,
                completed_at="2026-05-14T10:00:00Z", created_at=NOW, updated_at=NOW,
            ),
            AssessmentResponse(
                assessment_id=gad.id, student_id=sp1.id, score=7.0, max_score=21.0,
                completed_at="2026-05-14T11:00:00Z", created_at=NOW, updated_at=NOW,
            ),
            MoodEntry(
                student_id=sp1.id, entry_date="2026-05-14", mood_level=4, mood_label="Good",
                created_at=NOW, updated_at=NOW,
            ),
            MoodEntry(
                student_id=sp2.id, entry_date="2026-05-14", mood_level=2, mood_label="Low",
                created_at=NOW, updated_at=NOW,
            ),
        ])
        db.commit()

        token = get_token(client, admin_user.email, "Admin@1234")
        resp = client.get("/api/v1/analytics/", headers=auth_headers(token))
        assert resp.status_code == 200
        data = resp.json()
        stats = data["dashboard_stats"]

        assert stats["total_students"] == 2
        assert stats["total_counsellors"] == 1
        assert stats["total_sessions"] == 1
        assert stats["active_sessions"] == 1
        assert stats["cancelled_appointments"] == 1
        assert stats["total_counselling_requests"] == 2
        assert stats["pending_requests"] == 1

        assert stats["total_workshops"] == 1
        assert stats["workshop_registrations"] == 2
        assert stats["workshop_attendance_count"] == 1
        assert stats["workshop_participation_rate"] == 50.0

        assert stats["total_trainings"] == 1
        assert stats["training_enrollments"] == 2
        assert stats["completed_trainings"] == 1
        assert stats["avg_training_progress"] == 75.0

        assert stats["total_activities"] == 2
        assert stats["completed_activities"] == 1
        assert stats["avg_wellbeing_score"] == 70.0
        assert stats["mood_entries_count"] == 2
        assert stats["avg_mood_score"] == 3.0
        assert stats["assessment_submissions_count"] == 2

        cm = data["counselling_metrics"]
        assert cm["completed_sessions"] == 1
        assert cm["confirmed_appointments"] == 1
        assert cm["cancelled_appointments"] == 1
        assert cm["total_requests"] == 2

        ws_list = data["workshop_attendance"]
        assert len(ws_list) == 1
        assert ws_list[0]["registered"] == 2
        assert ws_list[0]["attended"] == 1
        assert ws_list[0]["participation_rate"] == 50.0

        tr_list = data["training_progress"]
        assert len(tr_list) == 1
        assert tr_list[0]["enrolled"] == 2
        assert tr_list[0]["completed"] == 1
        assert tr_list[0]["inProgress"] == 1
        assert tr_list[0]["avgProgress"] == 75.0

        domain_map = {d["metric"]: d["value"] for d in data["wellbeing_domains"]}
        assert domain_map["Mood Balance (PHQ-9)"] == 66.7
        assert domain_map["Anxiety Mgmt (GAD-7)"] == 66.7
        assert domain_map["Daily Mood Index"] == 60.0
        assert domain_map["Overall Wellbeing"] == 70.0
        assert domain_map["Activity Completion"] == 50.0

        may_point = next(m for m in data["monthly_engagement"] if m["month"] == "May")
        assert may_point["sessions"] == 1
        assert may_point["workshops"] == 2
        assert may_point["trainings"] == 2
        assert may_point["selfHelp"] == 2
        assert may_point["assessments"] == 2

    def test_date_range_filtering_and_trends(self, client, db, admin_user, student_user, counsellor_user):
        _, sp = student_user
        _, cp = counsellor_user

        # Prior window: 2026-04-01..2026-04-10 (2 completed sessions)
        # Current window: 2026-04-11..2026-04-20 (1 completed session -> -50% trend)
        db.add_all([
            Appointment(
                student_id=sp.id, counsellor_id=cp.id,
                appointment_type=AppointmentType.CHAT, status=AppointmentStatus.COMPLETED,
                appointment_date="2026-04-03", appointment_time="10:00",
                created_at=NOW, updated_at=NOW,
            ),
            Appointment(
                student_id=sp.id, counsellor_id=cp.id,
                appointment_type=AppointmentType.CHAT, status=AppointmentStatus.COMPLETED,
                appointment_date="2026-04-08", appointment_time="10:00",
                created_at=NOW, updated_at=NOW,
            ),
            Appointment(
                student_id=sp.id, counsellor_id=cp.id,
                appointment_type=AppointmentType.CHAT, status=AppointmentStatus.COMPLETED,
                appointment_date="2026-04-15", appointment_time="10:00",
                created_at=NOW, updated_at=NOW,
            ),
            MoodEntry(
                student_id=sp.id, entry_date="2026-04-05", mood_level=2, mood_label="Low",
                created_at=NOW, updated_at=NOW,
            ),
            MoodEntry(
                student_id=sp.id, entry_date="2026-04-15", mood_level=4, mood_label="Good",
                created_at=NOW, updated_at=NOW,
            ),
        ])
        db.commit()

        token = get_token(client, admin_user.email, "Admin@1234")

        # Window with previous=2, current=1 -> -50.0% sessions; previous=2 mood, current=4 mood -> +100.0% wellbeing
        resp = client.get(
            "/api/v1/analytics/?date_from=2026-04-11&date_to=2026-04-20",
            headers=auth_headers(token),
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["dashboard_stats"]["total_sessions"] == 1
        assert data["dashboard_stats"]["mood_entries_count"] == 1
        assert data["dashboard_stats"]["trends"]["sessions"]["value"] == -50.0
        assert data["dashboard_stats"]["trends"]["sessions"]["label"] == "vs prior period"
        assert data["dashboard_stats"]["trends"]["wellbeing"]["value"] == 100.0

        # Window where prior window (2026-03-22..2026-03-31) has 0 sessions -> trend value must be None
        resp_zero_prev = client.get(
            "/api/v1/analytics/?date_from=2026-04-01&date_to=2026-04-10",
            headers=auth_headers(token),
        )
        assert resp_zero_prev.status_code == 200
        zp = resp_zero_prev.json()["dashboard_stats"]
        assert zp["total_sessions"] == 2
        assert zp["trends"]["sessions"]["value"] is None

        # Invalid range & bad date format validation
        assert client.get(
            "/api/v1/analytics/?date_from=2026-05-10&date_to=2026-05-01",
            headers=auth_headers(token),
        ).status_code == 400
        assert client.get(
            "/api/v1/analytics/?date_from=not-a-date",
            headers=auth_headers(token),
        ).status_code == 400
