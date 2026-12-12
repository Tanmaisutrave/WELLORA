"""
Pytest fixtures – in-memory SQLite database, test client, and auth helpers.
Using SQLite for tests avoids MySQL dependency during CI/CD.
"""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.core.database import Base, get_db
from app.core.security import hash_password
from app.models.user import User, UserRole, StudentProfile, CounsellorProfile, AvailabilityStatus
from app.utils.helpers import now_iso

SQLALCHEMY_TEST_URL = "sqlite:///./test_wellora.db"

engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def create_tables():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db():
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    yield session
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture()
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Seed helpers
# ---------------------------------------------------------------------------
NOW = now_iso()


@pytest.fixture()
def admin_user(db) -> User:
    user = User(
        email="testadmin@wellora.edu",
        password_hash=hash_password("Admin@1234"),
        name="Test Admin", role=UserRole.ADMIN,
        is_active=True, created_at=NOW, updated_at=NOW,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def counsellor_user(db) -> tuple[User, CounsellorProfile]:
    user = User(
        email="testcounsellor@wellora.edu",
        password_hash=hash_password("Counsel@1234"),
        name="Test Counsellor", role=UserRole.COUNSELLOR,
        is_active=True, created_at=NOW, updated_at=NOW,
    )
    db.add(user)
    db.flush()
    cp = CounsellorProfile(
        user_id=user.id, title="Test Counsellor",
        availability_status=AvailabilityStatus.AVAILABLE,
        rating=0.0, total_sessions=0,
        created_at=NOW, updated_at=NOW,
    )
    db.add(cp)
    db.commit()
    db.refresh(user)
    return user, cp


@pytest.fixture()
def student_user(db) -> tuple[User, StudentProfile]:
    user = User(
        email="teststudent@wellora.edu",
        password_hash=hash_password("Student@1234"),
        name="Test Student", role=UserRole.STUDENT,
        is_active=True, created_at=NOW, updated_at=NOW,
    )
    db.add(user)
    db.flush()
    sp = StudentProfile(
        user_id=user.id, student_number="TSTEST001",
        department="Computer Science", year_of_study="1st Year",
        created_at=NOW, updated_at=NOW,
    )
    db.add(sp)
    db.commit()
    db.refresh(user)
    return user, sp


@pytest.fixture()
def student_user_2(db) -> tuple[User, StudentProfile]:
    user = User(
        email="teststudent2@wellora.edu",
        password_hash=hash_password("Student@1234"),
        name="Test Student 2", role=UserRole.STUDENT,
        is_active=True, created_at=NOW, updated_at=NOW,
    )
    db.add(user)
    db.flush()
    sp = StudentProfile(
        user_id=user.id, student_number="TSTEST002",
        department="Psychology", year_of_study="2nd Year",
        created_at=NOW, updated_at=NOW,
    )
    db.add(sp)
    db.commit()
    db.refresh(user)
    return user, sp


def get_token(client, email: str, password: str, role: str = None) -> str:
    payload = {"email": email, "password": password}
    if role:
        payload["role"] = role
    resp = client.post("/api/v1/auth/login", json=payload)
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}
