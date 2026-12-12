# WELLORA Backend – FastAPI + MySQL

Complete backend for the WELLORA University Mental Health and Wellbeing Platform.

---

## Technology Stack

| Component | Version |
|---|---|
| Python | 3.12 |
| FastAPI | 0.115.5 |
| SQLAlchemy | 2.0.36 |
| Alembic | 1.14.0 |
| MySQL (production) | 8.0+ |
| SQLite (testing) | built-in |
| Argon2 password hashing | passlib[argon2] |
| JWT authentication | python-jose |
| WebSockets | websockets 13.1 |
| Rate limiting | slowapi |
| Uvicorn ASGI server | 0.32.1 |

---

## Project Structure

```
backend/
├── app/
│   ├── api/v1/endpoints/   # All route handlers
│   │   ├── auth.py
│   │   ├── students.py
│   │   ├── counsellors.py
│   │   ├── admin.py
│   │   ├── appointments.py
│   │   ├── counselling.py
│   │   ├── chat.py          # REST + WebSocket
│   │   ├── resources.py
│   │   ├── mood.py
│   │   ├── assessments.py
│   │   ├── workshops.py
│   │   ├── trainings.py
│   │   ├── activities.py
│   │   ├── notifications.py
│   │   └── analytics.py
│   ├── core/
│   │   ├── config.py        # Settings from .env
│   │   ├── database.py      # SQLAlchemy engine + session
│   │   └── security.py      # Argon2 + JWT
│   ├── dependencies/
│   │   └── auth.py          # Role guards (require_student, require_admin, etc.)
│   ├── models/              # SQLAlchemy ORM models (25 tables)
│   ├── schemas/             # Pydantic request/response schemas
│   ├── services/            # Business logic (notifications)
│   └── utils/               # Helpers, audit logger
├── alembic/                 # Migration scripts
├── scripts/
│   └── seed.py              # Development seed data
├── tests/                   # Pytest test suite (53 tests)
├── requirements.txt
├── pytest.ini
├── alembic.ini
└── .env.example
```

---

## Quick Start (Windows PowerShell)

### 1. Prerequisites

- Python 3.12 (use `py -3.12 --version` to verify)
- MySQL 8.0+ running locally (or update `DB_*` settings in `.env`)

### 2. Set up MySQL

```sql
CREATE DATABASE wellora_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'wellora_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON wellora_db.* TO 'wellora_user'@'localhost';
FLUSH PRIVILEGES;
```

### 3. Create virtual environment and install dependencies

```powershell
cd "d:\3rd year 2nd sem\serviousnow project\wellora\backend"
py -3.12 -m venv venv
.\venv\Scripts\pip install -r requirements.txt
```

### 4. Configure environment

```powershell
Copy-Item .env.example .env
# Edit .env with your database credentials and a strong SECRET_KEY
notepad .env
```

### 5. Run database migrations

```powershell
.\venv\Scripts\alembic upgrade head
```

### 6. Seed development data (optional)

```powershell
.\venv\Scripts\python scripts\seed.py
```

Demo credentials after seeding:

| Role | Email | Password |
|---|---|---|
| Admin | admin@wellora.edu | Admin@1234 |
| Counsellor | counsellor@wellora.edu | Counsel@1234 |
| Counsellor | dr.okafor@wellora.edu | Counsel@1234 |
| Student | student@wellora.edu | Student@1234 |
| Student | james.chen@wellora.edu | Student@1234 |

### 7. Start the server

```powershell
.\venv\Scripts\uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 8. Access API documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc:       http://localhost:8000/redoc
- Health:      http://localhost:8000/health

---

## Running Tests

```powershell
cd "d:\3rd year 2nd sem\serviousnow project\wellora\backend"
.\venv\Scripts\pytest
```

Tests use an in-memory SQLite database — no MySQL required for testing.

---

## API Routes Summary

| Prefix | Description |
|---|---|
| `POST /api/v1/auth/register` | Student registration |
| `POST /api/v1/auth/login` | Login (all roles) |
| `POST /api/v1/auth/refresh` | Rotate refresh token |
| `POST /api/v1/auth/logout` | Revoke refresh token |
| `GET  /api/v1/auth/me` | Current user profile |
| `GET  /api/v1/students/dashboard` | Student dashboard |
| `GET  /api/v1/counsellors/dashboard` | Counsellor dashboard |
| `GET  /api/v1/admin/dashboard` | Admin dashboard |
| `GET  /api/v1/appointments/` | List appointments |
| `POST /api/v1/appointments/` | Book appointment |
| `GET  /api/v1/chat/conversations` | List chat conversations |
| `WS   /api/v1/chat/ws/{conv_id}?token=` | Real-time chat WebSocket |
| `GET  /api/v1/resources/` | Self-help resources |
| `GET  /api/v1/mood/` | Mood entries |
| `POST /api/v1/mood/` | Log mood |
| `GET  /api/v1/assessments/` | List assessments |
| `POST /api/v1/assessments/{id}/submit` | Submit assessment |
| `GET  /api/v1/workshops/` | List workshops |
| `POST /api/v1/workshops/{id}/register` | Register for workshop |
| `GET  /api/v1/trainings/` | List trainings |
| `POST /api/v1/trainings/{id}/enrol` | Enrol in training |
| `GET  /api/v1/activities/my` | Student activity history |
| `GET  /api/v1/activities/admin/stats` | Admin activity stats |
| `GET  /api/v1/activities/admin/export-csv` | Export CSV |
| `GET  /api/v1/notifications/` | User notifications |
| `GET  /api/v1/analytics/` | Full analytics |
| `GET  /api/v1/admin/users` | User management |
| `GET  /api/v1/admin/audit-logs` | Audit log |

Full interactive documentation available at `/docs`.

---

## Security Notes

- Passwords hashed with Argon2 (never stored in plain text)
- JWT access tokens (60 min) + refresh tokens (7 days, stored hashed)
- Role-based access control on every protected endpoint
- Clinical session notes (`clinical_notes`) are **never** exposed in analytics or general APIs
- Students cannot modify `is_self_reported=False` activity records
- Rate limiting on auth endpoints
- CORS restricted to configured frontend origin
- Audit log records all admin user management operations
