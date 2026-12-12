"""
Security, RBAC, password-reset token isolation, IDOR, and production-config audit tests.
"""
from __future__ import annotations

import os
import subprocess
from pathlib import Path

import pytest
from jose import jwt
from sqlalchemy import create_engine, inspect

from app.core.config import Settings, settings
from app.core.database import Base
from app.core.security import hash_password
from app.models.appointment import Appointment, AppointmentStatus, AppointmentType
from app.models.counselling import CounsellingRequest, RequestStatus, RequestType
from app.models.user import AvailabilityStatus, CounsellorProfile, User, UserRole
from tests.conftest import NOW, auth_headers, get_token


class TestProductionConfigGuard:
    def test_production_rejects_default_secret_wildcard_cors_and_seed(self):
        with pytest.raises(ValueError, match="SECRET_KEY"):
            Settings(
                ENVIRONMENT="production",
                SECRET_KEY="change-this-secret-key-in-production-min-32-chars",
                CORS_ORIGINS="https://app.wellora.edu",
                SEED_ENABLED=False,
            )

        with pytest.raises(ValueError, match="CORS_ORIGINS"):
            Settings(
                ENVIRONMENT="production",
                SECRET_KEY="A" * 40,
                CORS_ORIGINS="*",
                SEED_ENABLED=False,
            )

        with pytest.raises(ValueError, match="SEED_ENABLED"):
            Settings(
                ENVIRONMENT="production",
                SECRET_KEY="A" * 40,
                CORS_ORIGINS="https://app.wellora.edu",
                SEED_ENABLED=True,
            )

        valid = Settings(
            ENVIRONMENT="production",
            SECRET_KEY="A" * 40,
            CORS_ORIGINS="https://app.wellora.edu",
            SEED_ENABLED=False,
        )
        assert valid.is_development is False


class TestPasswordResetAndTokenSecurity:
    def test_reset_password_rejects_access_and_refresh_tokens_and_single_use(self, client, student_user):
        s_user, _ = student_user
        login_resp = client.post(
            "/api/v1/auth/login",
            json={"email": s_user.email, "password": "Student@1234", "role": "student"},
        )
        assert login_resp.status_code == 200
        access_tok = login_resp.json()["access_token"]
        refresh_tok = login_resp.json()["refresh_token"]

        # Access token & refresh token MUST NOT work for password reset
        assert client.post(
            "/api/v1/auth/reset-password",
            json={"token": access_tok, "new_password": "NewPassword999", "confirm_password": "NewPassword999"},
        ).status_code == 400
        assert client.post(
            "/api/v1/auth/reset-password",
            json={"token": refresh_tok, "new_password": "NewPassword999", "confirm_password": "NewPassword999"},
        ).status_code == 400

        # Proper forgot-password token works once, revokes old refresh token, and cannot be reused
        fp_resp = client.post("/api/v1/auth/forgot-password", json={"email": s_user.email})
        assert fp_resp.status_code == 200
        reset_tok = fp_resp.json()["token"]

        reset_ok = client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_tok, "new_password": "NewPassword999", "confirm_password": "NewPassword999"},
        )
        assert reset_ok.status_code == 200

        # Reusing the same reset token must fail
        assert client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_tok, "new_password": "AnotherPassword888", "confirm_password": "AnotherPassword888"},
        ).status_code == 400

        # Old refresh token must be revoked after password reset
        assert client.post(
            "/api/v1/auth/refresh",
            json={"refresh_token": refresh_tok},
        ).status_code == 401

    def test_malformed_jwt_sub_returns_401(self, client):
        bad_tok = jwt.encode(
            {"sub": "not-an-integer", "role": "student", "type": "access"},
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM,
        )
        resp = client.get("/api/v1/auth/me", headers=auth_headers(bad_tok))
        assert resp.status_code == 401


class TestCrossUserIDORAndMigrations:
    def test_counsellor_cannot_update_another_counsellor_appointment(
        self, client, db, student_user, counsellor_user
    ):
        _, sp = student_user
        _, cp1 = counsellor_user

        c2 = User(
            email="idor_counsel2@wellora.edu",
            password_hash=hash_password("Counsel@1234"),
            name="Other Counsellor",
            role=UserRole.COUNSELLOR,
            is_active=True,
            created_at=NOW,
            updated_at=NOW,
        )
        db.add(c2)
        db.flush()
        cp2 = CounsellorProfile(
            user_id=c2.id,
            title="Counsellor",
            availability_status=AvailabilityStatus.AVAILABLE,
            created_at=NOW,
            updated_at=NOW,
        )
        db.add(cp2)
        db.flush()

        apt = Appointment(
            student_id=sp.id,
            counsellor_id=cp1.id,
            appointment_type=AppointmentType.FACE_TO_FACE,
            status=AppointmentStatus.PENDING,
            appointment_date="2027-01-15",
            appointment_time="10:00",
            duration_minutes=50,
            created_at=NOW,
            updated_at=NOW,
        )
        db.add(apt)
        db.commit()

        c2_token = get_token(client, c2.email, "Counsel@1234")
        resp = client.patch(
            f"/api/v1/appointments/{apt.id}/status",
            headers=auth_headers(c2_token),
            json={"status": "confirmed"},
        )
        assert resp.status_code == 403

    def test_student_cannot_cancel_another_student_counselling_request(
        self, client, db, student_user, student_user_2
    ):
        s1, sp1 = student_user
        s2, _ = student_user_2
        req = CounsellingRequest(
            student_id=sp1.id,
            request_type=RequestType.LIVE,
            status=RequestStatus.PENDING,
            reason="Need support",
            created_at=NOW,
            updated_at=NOW,
        )
        db.add(req)
        db.commit()

        s2_token = get_token(client, s2.email, "Student@1234")
        resp = client.patch(
            f"/api/v1/counselling/requests/{req.id}/cancel",
            headers=auth_headers(s2_token),
        )
        assert resp.status_code == 403

    def test_alembic_upgrade_head_creates_complete_schema(self, tmp_path):
        db_file = tmp_path / "alembic_e2e.db"
        url = f"sqlite:///{db_file.as_posix()}"
        env = os.environ.copy()
        env["DATABASE_URL"] = url
        backend_dir = Path(__file__).resolve().parents[1]
        subprocess.check_call(
            [str(backend_dir / "venv" / "Scripts" / "python.exe"), "-m", "alembic", "upgrade", "head"],
            cwd=str(backend_dir),
            env=env,
        )
        eng = create_engine(url)
        try:
            db_tables = set(inspect(eng).get_table_names()) - {"alembic_version"}
            orm_tables = set(Base.metadata.tables.keys())
            assert db_tables == orm_tables
        finally:
            eng.dispose()
