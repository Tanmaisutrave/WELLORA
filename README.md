# WELLORA — Student Mental Health & Wellness Platform

[![React](https://img.shields.io/badge/React-18.2-3A0F34?logo=react&logoColor=EAAA00)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3A0F34?logo=typescript&logoColor=EAAA00)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.1-3A0F34?logo=vite&logoColor=EAAA00)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-3A0F34?logo=tailwindcss&logoColor=EAAA00)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115.5-3A0F34?logo=fastapi&logoColor=EAAA00)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12-3A0F34?logo=python&logoColor=EAAA00)](https://www.python.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-3A0F34?logo=mysql&logoColor=EAAA00)](https://www.mysql.com/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0.36-3A0F34)](https://www.sqlalchemy.org/)

**WELLORA** is a unified, role-based university student mental health and wellness platform that connects **students**, **counsellors**, and **university administrators** through a calm, accessible digital ecosystem.

> **Disclaimer:** WELLORA is an educational and campus wellness demonstration platform. It supports self-reflection, counselling coordination, and wellness resource discovery, and **does not provide clinical diagnosis, emergency medical response, or medical treatment**.

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Complete Feature Documentation](#4-complete-feature-documentation)
5. [Feature Workflows](#5-feature-workflows)
6. [Technology Stack](#6-technology-stack)
7. [System Architecture](#7-system-architecture)
8. [Database Documentation](#8-database-documentation)
9. [Authentication and Authorization](#9-authentication-and-authorization)
10. [API Documentation](#10-api-documentation)
11. [Project Directory Structure](#11-project-directory-structure)
12. [Installation and Setup Guide](#12-installation-and-setup-guide)
13. [Environment Variables](#13-environment-variables)
14. [User Roles and Permissions](#14-user-roles-and-permissions)
15. [Security and Privacy](#15-security-and-privacy)
16. [Screenshots and Visual Documentation](#16-screenshots-and-visual-documentation)
17. [Future Enhancements](#17-future-enhancements)
18. [Contribution Guidelines](#18-contribution-guidelines)
19. [Troubleshooting](#19-troubleshooting)
20. [Project Status and License](#20-project-status-and-license)

---

## 1. Project Introduction

University students frequently navigate intense academic schedules, examination stress, relocation, and personal transitions while campus support options remain scattered across separate portals, email chains, and office noticeboards.

**WELLORA** brings campus wellbeing support together in a single, structured full-stack web application:

- **Students** can monitor daily mood trends, complete self-reflection assessments (PHQ-9, GAD-7, and general wellbeing check-ins), practice guided self-help exercises, book face-to-face or live counselling slots, chat in real time with counsellors, register for campus workshops, and complete multi-module trainings with certificates.
- **Counsellors** can review incoming appointment requests, manage weekly Morning/Afternoon/Evening availability and leave dates across timezones, conduct real-time WebSocket chat sessions, and inspect their daily and monthly schedules.
- **University Administrators** can manage student and counsellor accounts, create and archive workshops and trainings, monitor aggregated platform activity (with CSV export), review public contact enquiries, and track institutional analytics without exposing clinical notes.

---

## 2. Problem Statement

Students in higher education commonly encounter interconnected barriers to timely wellbeing support:

- **Academic and Examination Pressure:** High coursework loads, tight deadlines, and exam anxiety often go unaddressed until stress escalates.
- **Fragmented Access to Counselling:** Booking appointments or finding which counsellor is available at a given campus centre requires manual enquiries or disconnected tools.
- **Limited Awareness of Support Resources:** Curated self-help guides, mindfulness practices, and peer-support trainings are difficult to discover in one place.
- **Lack of Personal Progress Visibility:** Students rarely have a centralized way to track daily emotional patterns, completed wellness habits, or upcoming sessions.
- **Communication & Scheduling Gaps:** Counsellors lack unified queues for pending session requests, availability rules, and private student chats, while university leadership lacks real-time aggregated utilization metrics.

WELLORA addresses these challenges by uniting public informational discovery, self-guided wellbeing tools, concurrency-safe appointment booking, real-time chat, and privacy-scoped administrative analytics inside one cohesive platform.

---

## 3. Project Objectives

- Provide a centralized, stigma-free university student wellness portal.
- Simplify counselling discovery, real-time slot generation, and appointment management across face-to-face, chat, and live modalities.
- Support real-time, authenticated communication between students and counsellors via WebSockets and REST fallback.
- Encourage daily reflection through mood check-ins, trend charts, and self-reflection assessments.
- Deliver curated educational resources, self-help exercises, campus workshops, and certified skill trainings.
- Streamline counsellor scheduling with configurable weekly periods, timezone support, and unavailable-date blocks.
- Provide university administrators with database-backed aggregate engagement analytics and audit logging.

---

## 4. Complete Feature Documentation

All features listed below are implemented in the repository. Planned extensions (such as the AI Wellness Companion and Focus Mode) are documented separately in [Future Enhancements](#17-future-enhancements).

### A. Public Website

| Page | Route | Implemented Capabilities |
|---|---|---|
| **Home** | `/` | Editorial 3D hero section with mouse-reactive lighting, quick-access service dock, interactive 3D service cards, live backend counts (active counsellors, campus centres, published guides), interactive 4-step preview, animated FAQ accordion, and CTA banner. |
| **About** | `/about` | Vision, Mission, and Values triad, core wellbeing principles, campus goals, and live accredited counselling team directory loaded from `/api/v1/counsellors/`. |
| **Services** | `/services` | Interactive pathway filter (`All Pathways`, `1-on-1 Counselling`, `Self-Help & Mood`, `Workshops & Trainings`) showcasing 24×7 Live Counselling, Chat Counselling, Face-to-Face Care, Assessments & Mood Tracker, Workshops, Specialised Trainings, and Self-Help Resources. |
| **How It Works** | `/how-it-works` | Interactive 4-step student journey (`01 Create Account`, `02 Explore Services`, `03 Get Support`, `04 Stay Well`) with step inspector strip and support pathways. |
| **Our Impact** | `/impact` | Transparent live backend directory counts (counsellors available, campus locations, published resources, cumulative counsellor sessions chart) plus admin-scoped institutional metrics when signed in as Admin. |
| **Resources** | `/resources` | Searchable, filterable educational library by topic (`Anxiety`, `Stress`, `Mindfulness`, `Self-Care`, `Sleep`, `Academic`, `Relationships`, `Depression`, `Crisis Support`) and format (`article`, `guide`, `worksheet`, `video`, `podcast`) with Featured Guides and preview modal. |
| **Contact** | `/contact` | Emergency crisis notice, direct contact cards, live campus counselling locations (`/api/v1/counselling/locations`), and rate-limited contact enquiry submission form persisted to MySQL via `POST /api/v1/contact/`. |

### B. Authentication Pages

| Page | Route(s) | Implemented Capabilities |
|---|---|---|
| **Login** | `/login`, `/login/counsellor`, `/login/admin` | Role selector (`Student`, `Counsellor`, `Admin`), seeded demo quick-fill buttons, React Hook Form + Zod validation, password visibility toggle, and role-verified JWT authentication. |
| **Register** | `/register` | Student account registration with full name, university email, student ID, phone, department, year of study, password strength rules, confirmation match, terms agreement, and browser autofill synchronization. |
| **Forgot Password** | `/forgot-password` | Password reset request form integrated with `POST /api/v1/auth/forgot-password` (rate-limited; returns reset token in `development` mode without leaking account existence). |

### C. Student Portal (`/student/*`)

| Module | Route | Implemented Capabilities |
|---|---|---|
| **Student Dashboard** | `/student/dashboard` | Personalized greeting, radial Wellness Score ring, Today's Focus checklist (auto-tracks today's mood log & self-help completion), 7/14-day Mood Trend chart, Quick Actions, Upcoming Counselling sessions, Recent Activities, Unread Alerts, Recommended Resources, Upcoming Workshops, and Daily Reflection card. |
| **24×7 Live Counselling** | `/student/live-counselling` | Displays live counsellor availability counts (`available`, `busy`, `offline`), specialisations, ratings, and live session request modal (`appointment_type: 'live'`). |
| **Chat Counselling** | `/student/chat` | Start new private conversations with counsellors, view conversation threads with unread counts, and chat in real time over authenticated WebSockets (`/api/v1/chat/ws/{conv_id}`) with REST fallback. |
| **Face-to-Face Counselling** | `/student/face-to-face` | Browse verified campus counselling centres and counsellor profiles; book in-person sessions with dynamic date/slot availability fetched from `GET /api/v1/counsellors/{id}/available-slots`. |
| **Appointments** | `/student/appointments` | List and Calendar group views, Upcoming/Past/All tabs, counsellor search, appointment cancellation confirmation dialog, and real-time slot-validated rescheduling modal. |
| **Self-Help Centre** | `/student/self-help` | Filterable self-help exercises (`Meditation`, `Breathing`, `Journaling`, `Exercise`, `Sleep`, `Nutrition`, `Social`), step-by-step instructions, benefits, and daily completion logging (`POST /api/v1/activities/my/self-help`). |
| **Assessments & Mood** | `/student/assessments` | Daily 1–5 mood check-in with reflection notes, 7-entry history bars, 17-day mood trend chart, and interactive PHQ-9, GAD-7, and Wellbeing self-assessments with instant scoring and non-diagnostic disclaimers. |
| **Workshops** | `/student/workshops` | Search and filter campus/online workshops by category and status, view live capacity progress bars, and register/waitlist/unregister in one click. |
| **Specialised Trainings** | `/student/trainings` | Browse beginner/intermediate/advanced programmes, enrol, advance module progress (`PATCH /api/v1/trainings/{id}/progress`), and earn unique certificate IDs upon 100% completion. |
| **My Activities** | `/student/activities` | Activity summary KPIs, completion progress bar, weekly/monthly Recharts bar charts, category breakdown, achievements/badges grid, self-reported activity completion, filterable log, and CSV export. |
| **Notifications & Settings** | `/student/notifications`, `/student/settings` | Mark single or all notifications read; update student profile details, change password, and save notification & privacy preferences. |

### D. Counsellor Portal (`/counsellor/*`)

| Module | Route | Implemented Capabilities |
|---|---|---|
| **Counsellor Dashboard** | `/counsellor/dashboard` | Personalized overview with KPIs (Today's Sessions, Students Supported, Completed Sessions, Avg. Rating), Today's Sessions queue, modality breakdown Donut chart, Pending Booking Requests (Accept/Decline inline), and weekly availability summary. |
| **Session Management** | `/counsellor/sessions` | Filter all counsellor appointments (`all`, `pending`, `confirmed`, `completed`), search by student name, accept/decline pending requests, and mark confirmed sessions complete (triggering student achievements). |
| **Chat Workspace** | `/counsellor/chat` | Real-time WebSocket + REST chat workspace with student conversations, unread counters, live connection status, and Close Session action. |
| **Appointment Calendar & Availability** | `/counsellor/calendar` | Interactive monthly calendar grid showing confirmed/pending/completed appointments and blocked leave days, quick period toggles for the selected date, plus full `AvailabilityManager` (timezone selector, weekday active toggles, Morning/Afternoon/Evening time ranges, copy Mon–Fri, and unavailable/leave dates). |
| **My Profile** | `/counsellor/profile` | View and edit bio, phone, and live availability status (`available`, `busy`, `offline`), plus qualifications, specialisations, and weekly schedule snapshot. |
| **Notifications & Settings** | `/counsellor/notifications`, `/counsellor/settings` | View and manage notifications, update contact info, and change account password. |

### E. Admin Portal (`/admin/*`)

| Module | Route | Implemented Capabilities |
|---|---|---|
| **Admin Dashboard** | `/admin/dashboard` | Platform KPIs with dynamic period-over-period trends (Students, Counsellors, Appointments, Workshops), Monthly User Engagement area chart, Wellbeing Assessments & Service Utilisation breakdown, Recent Contact Enquiries, and Quick Management cards. |
| **User Management** | `/admin/users` | Tabbed Student and Counsellor directories, student search, Create User modal (Student/Counsellor/Admin), and account activation/deactivation (with audit logging and self-deactivation protection). |
| **Services & Programs** | `/admin/services` | Create, edit, and archive campus Workshops and Specialised Trainings with capacity and status management. |
| **Activity Monitoring** | `/admin/activities` | Privacy-safe aggregated engagement monitor (never exposes clinical notes), weekly/monthly trend lines, category bar chart, date/type/status filters, and server-side CSV export (`GET /api/v1/activities/admin/export-csv`). |
| **Analytics & Reports** | `/admin/analytics` | Date-range filterable analytics suite covering engagement timelines, service utilisation, workshop attendance rates, training progress, wellbeing domain radar chart, and comprehensive multi-section CSV report export. |
| **Contact Enquiries** | `/admin/enquiries` | Review public contact submissions by status (`new`, `in_progress`, `resolved`), search by sender/subject, and record administrative responses/notes with audit logging. |
| **Notifications & Settings** | `/admin/notifications`, `/admin/settings` | View system notifications, manage profile name/phone, and update password. |

---

## 5. Feature Workflows

```mermaid
flowchart LR
    subgraph Student["Student Journey"]
        S1["Register / Log In"] --> S2["Student Dashboard"]
        S2 --> S3["Daily Mood & Self-Help"]
        S2 --> S4["Explore Counsellors & Slots"]
        S4 --> S5["Book Appointment / Start Chat"]
        S5 --> S6["Attended Sessions & Trainings"]
        S6 --> S7["Activities & Milestones"]
    end

    subgraph Counsellor["Counsellor Workflow"]
        C1["Counsellor Log In"] --> C2["Counsellor Dashboard"]
        C2 --> C3["Review Pending Requests"]
        C3 --> C4["Accept / Decline Sessions"]
        C2 --> C5["Configure Weekly Availability"]
        C4 --> C6["Real-Time WebSocket Chat / Session"]
        C6 --> C7["Mark Session Complete"]
    end

    subgraph Admin["Admin Governance"]
        A1["Admin Log In"] --> A2["Platform Overview"]
        A2 --> A3["User & Staff Management"]
        A2 --> A4["Create Workshops & Trainings"]
        A2 --> A5["Aggregated Analytics & CSV"]
        A2 --> A6["Respond to Contact Enquiries"]
    end
```

---

## 6. Technology Stack

### Frontend (`frontend/package.json`)

| Technology | Version | Purpose in WELLORA |
|---|---|---|
| **React** | `^18.2.0` | Component-based UI rendering across Public, Auth, Student, Counsellor, and Admin portals. |
| **TypeScript** | `^5.2.2` | End-to-end static typing for API payloads, stores, and UI components. |
| **Vite** | `^5.1.0` | Fast development server (`localhost:5173`) and optimized code-split production builds. |
| **Tailwind CSS** | `^3.4.1` | Utility-first styling implementing the Deep Aubergine, Marigold, Mocha Brown, Ice Silver, Pale Lavender, and Platinum Silver palette. |
| **Zustand** | `^4.5.2` | Lightweight client state for authentication/token hydration (`authStore`), notifications, activities, and toast alerts. |
| **Axios** | `^1.22.0` | Centralized HTTP client (`apiClient.ts`) with Bearer token injection and automatic 401 refresh-token rotation. |
| **React Router DOM** | `^6.22.0` | Lazy-loaded routes and role-enforced `ProtectedRoute` navigation. |
| **Framer Motion** | `^11.0.8` | Scroll reveals, spring-interpolated 3D card tilt, pointer spotlight lighting, and modal/accordion transitions. |
| **Recharts** | `^2.12.2` | Interactive area, bar, donut/pie, line, and radar charts for mood trends and analytics. |
| **React Hook Form & Zod** | `^7.51.0` / `^3.22.4` | Schema-validated authentication and public contact forms. |
| **Lucide React & date-fns** | `^0.344.0` / `^3.3.1` | Accessible iconography and date/calendar formatting. |
| **Typography (Google Fonts)** | — | `Space Grotesk` (headings), `Inter` (body), `Manrope` (navigation/UI), `Playfair Display` (editorial accents). |

### Backend & Database (`backend/requirements.txt`)

| Technology | Version | Purpose in WELLORA |
|---|---|---|
| **Python** | `3.12` | Backend runtime environment. |
| **FastAPI** | `0.115.5` | High-performance REST and WebSocket API framework with OpenAPI (`/docs`) generation. |
| **SQLAlchemy** | `2.0.36` | Relational ORM modeling across 32 application tables and SQL aggregation queries. |
| **Alembic** | `1.14.0` | Versioned database schema migrations (`0000`–`0002`). |
| **MySQL + PyMySQL** | `8.0+` / `1.1.1` | Primary relational database (`wellora_db`) and pure-Python MySQL driver. |
| **Pydantic & pydantic-settings** | `2.10.3` / `2.6.1` | Strict request/response schema validation and `.env` configuration management. |
| **Passlib[argon2] & python-jose** | `1.7.4` / `3.3.0` | Argon2 password hashing and HS256 JWT token signing/verification. |
| **SlowAPI** | `0.1.9` | IP-based rate limiting on public contact and password recovery endpoints. |
| **WebSockets & Uvicorn** | `13.1` / `0.32.1` | Real-time bidirectional chat messaging and ASGI server runtime. |
| **Pytest & HTTPX** | `8.3.4` / `0.28.0` | Automated backend unit, security, and end-to-end test suite (90 tests collected). |

---

## 7. System Architecture

```mermaid
flowchart TB
    Users["Student / Counsellor / Admin Browser"] -->|"HTTPS / Client Routing"| ReactApp["React 18 + Vite Frontend<br/>(Zustand Stores & ProtectedRoute)"]
    ReactApp -->|"REST JSON + Bearer JWT"| AxiosClient["Axios API Client<br/>(401 Refresh Interceptor)"]
    ReactApp -->|"Short-Lived WS Ticket"| WebSocketHook["useChatSocket Hook<br/>(WebSocket Client)"]
    AxiosClient -->|"HTTP /api/v1/*"| FastAPI["FastAPI Backend<br/>(CORS, SlowAPI Limiter, Role Guards)"]
    WebSocketHook -->|"WS /api/v1/chat/ws/{id}"| FastAPI
    FastAPI -->|"ORM Queries & Row Locks"| SQLAlchemy["SQLAlchemy 2.0 + Availability & Notification Services"]
    SQLAlchemy -->|"mysql+pymysql"| MySQL[("MySQL 8 Database<br/>(wellora_db — 33 tables)")]
```

### Frontend–Backend Communication

1. **REST API (`/api/v1/*`):** `frontend/src/services/apiClient.ts` targets `VITE_API_URL` (default `http://localhost:8000/api/v1`), attaches the in-memory JWT `Authorization: Bearer <token>` header on every request, and queues concurrent 401 responses while transparently refreshing expired access tokens via `POST /api/v1/auth/refresh`.
2. **Real-Time WebSocket Chat:** Before opening a WebSocket (`WS /api/v1/chat/ws/{conv_id}?ticket=...`), the frontend fetches a 60-second single-conversation ticket via `POST /api/v1/chat/ws-ticket` so long-lived access tokens stay out of WebSocket URLs. If the socket is unavailable, messages automatically fall back to `POST /api/v1/chat/conversations/{conv_id}/messages`.
3. **Concurrency-Safe Slot Booking:** When booking or rescheduling an appointment, `counsellor_booking_guard` uses row-level `SELECT ... FOR UPDATE` on MySQL (`backend/app/services/availability_service.py`) alongside timezone-aware slot validation to prevent double bookings.

---

## 8. Database Documentation

The default MySQL development database name configured in `backend/app/core/config.py` and `backend/.env.example` is **`wellora_db`**. Running `alembic upgrade head` creates **33 tables** (`32` SQLAlchemy domain tables + `alembic_version`).

### Tables by Domain

| Domain | Tables | Purpose |
|---|---|---|
| **Identity & Auth** | `users`, `student_profiles`, `counsellor_profiles`, `refresh_tokens` | Core accounts, roles (`student`, `counsellor`, `admin`), notification/privacy flags, student academic info, counsellor specialisations, and hashed refresh tokens. |
| **Counselling & Scheduling** | `appointments`, `counselling_requests`, `counselling_sessions`, `counselling_locations`, `counsellor_availability`, `counsellor_unavailable_dates` | Scheduled bookings (`face-to-face`, `chat`, `live`), urgent/general support requests, session logs (with private `clinical_notes`), verified campus locations, weekly period windows, and leave dates. |
| **Real-Time Chat** | `chat_conversations`, `chat_messages` | Student–counsellor conversation threads, unread counters, status (`active`, `closed`, `pending`), and message history. |
| **Mood & Assessments** | `mood_entries`, `assessments`, `assessment_questions`, `assessment_responses` | Daily 1–5 mood entries with optional factors/notes, validated questionnaires (PHQ-9, GAD-7, Wellbeing), and scored student submissions. |
| **Resources & Self-Help** | `resources`, `self_help_activities` | Curated wellness library items and structured self-guided exercises (instructions, benefits, duration). |
| **Workshops & Trainings** | `workshops`, `workshop_registrations`, `workshop_attendance`, `trainings`, `training_enrollments`, `training_progress`, `certificates` | Event listings, waitlisted/confirmed registrations, attendance records, multi-module training programmes, module completion progress, and issued certificates. |
| **Activities & Gamification** | `activities`, `student_activities`, `achievements`, `student_achievements` | Activity catalog, student wellness logs (with `is_self_reported` integrity flag), milestone definitions, and earned student badges. |
| **Operations & Governance** | `notifications`, `audit_logs`, `contact_enquiries` | In-app notifications per user, admin/auth audit trail, and public contact form submissions with admin response tracking. |

### Core Entity Relationships

```mermaid
erDiagram
    users ||--o| student_profiles : "has student profile"
    users ||--o| counsellor_profiles : "has counsellor profile"
    users ||--o{ refresh_tokens : "owns"
    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "acts in"
    users ||--o{ contact_enquiries : "responds to"

    student_profiles ||--o{ appointments : "books"
    counsellor_profiles ||--o{ appointments : "conducts"
    appointments ||--o| counselling_sessions : "creates"
    student_profiles ||--o{ counselling_requests : "submits"
    counsellor_profiles ||--o{ counselling_requests : "assigned to"

    counsellor_profiles ||--o{ counsellor_availability : "configures"
    counsellor_profiles ||--o{ counsellor_unavailable_dates : "blocks"

    student_profiles ||--o{ chat_conversations : "participates"
    counsellor_profiles ||--o{ chat_conversations : "participates"
    chat_conversations ||--o{ chat_messages : "contains"
    users ||--o{ chat_messages : "sends"

    student_profiles ||--o{ mood_entries : "logs"
    assessments ||--o{ assessment_questions : "defines"
    assessments ||--o{ assessment_responses : "receives"
    student_profiles ||--o{ assessment_responses : "submits"

    workshops ||--o{ workshop_registrations : "tracks"
    student_profiles ||--o{ workshop_registrations : "registers"
    workshops ||--o{ workshop_attendance : "records"

    trainings ||--o{ training_enrollments : "enrols"
    student_profiles ||--o{ training_enrollments : "joins"
    trainings ||--o{ training_progress : "tracks"
    student_profiles ||--o{ certificates : "earns"

    student_profiles ||--o{ student_activities : "logs"
    achievements ||--o{ student_achievements : "awarded via"
    student_profiles ||--o{ student_achievements : "unlocks"
```

---

## 9. Authentication and Authorization

- **Registration (`POST /api/v1/auth/register`):** Creates an active `student` user + `student_profiles` row, validates email and student ID uniqueness, enforces password complexity (minimum 8 chars, 1 uppercase letter, 1 digit), hashes the password with **Argon2**, and returns an access/refresh token pair.
- **Login (`POST /api/v1/auth/login`):** Verifies Argon2 hash, checks `is_active`, optionally validates the role selected on `/login` (`student` / `counsellor` / `admin`), records a `user_login` entry in `audit_logs`, and issues JWT access (`60 min`) and refresh (`7 days`) tokens.
- **Token Refresh & Rotation (`POST /api/v1/auth/refresh`):** Validates the refresh token against SHA-256 hashed entries in `refresh_tokens`, revokes the old refresh token, and issues a fresh access/refresh pair.
- **Logout (`POST /api/v1/auth/logout`):** Revokes the refresh token in MySQL, clears in-memory Axios tokens, and resets Zustand stores.
- **Frontend Route Guard (`ProtectedRoute.tsx`):** Redirects unauthenticated users to `/login` and redirects authenticated users who visit another role's portal back to their own dashboard (`/student/dashboard`, `/counsellor/dashboard`, or `/admin/dashboard`).
- **Backend Role Dependencies (`backend/app/dependencies/auth.py`):** Every protected endpoint enforces `get_current_user`, `require_student`, `require_counsellor`, `require_admin`, or `require_counsellor_or_admin` server-side regardless of frontend navigation.

---

## 10. API Documentation

Interactive OpenAPI documentation is served automatically when the backend is running:

- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
- **Health Check:** `http://localhost:8000/health`

All v1 routes are mounted under **`/api/v1`**:

| Module | Key Endpoints | Auth / Role |
|---|---|---|
| **Auth** (`/auth`) | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `POST /forgot-password`, `POST /reset-password`, `POST /change-password`, `GET /me` | Public (login/register/recovery); Authenticated (`/me`, `/change-password`) |
| **Students** (`/students`) | `GET /dashboard`, `GET /profile`, `PATCH /profile`, `PATCH /notification-preferences`, `PATCH /privacy-preferences`, `GET /`, `GET /{student_id}` | Student (`/dashboard`, `/profile`, prefs); Admin (`GET /`, `GET /{id}`) |
| **Counsellors** (`/counsellors`) | `GET /`, `GET /{counsellor_id}`, `GET /{id}/available-slots`, `GET /dashboard`, `GET\|PATCH /profile`, `GET /calendar`, `GET /sessions`, `GET\|PUT /availability`, `PATCH /availability/periods`, `POST\|DELETE /availability/unavailable-dates`, `GET /admin/list`, `GET\|PUT /admin/{id}/availability` | Public (`GET /`, `GET /{id}`); Authenticated (`available-slots`); Counsellor; Admin (`/admin/*`) |
| **Counselling** (`/counselling`) | `GET /locations`, `POST /locations`, `GET /available-counsellors`, `POST /requests`, `GET /requests`, `PATCH /requests/{id}/assign`, `PATCH /requests/{id}/cancel`, `GET /sessions`, `PATCH /sessions/{id}/status` | Public (`/locations`, `/available-counsellors`); Student/Counsellor/Admin scoped |
| **Appointments** (`/appointments`) | `GET /`, `POST /`, `GET /{apt_id}`, `PATCH /{apt_id}/reschedule`, `PATCH /{apt_id}/cancel`, `PATCH /{apt_id}/status` | Student (book/reschedule/own); Counsellor/Admin (`status` updates) |
| **Chat** (`/chat`) | `GET\|POST /conversations`, `GET /conversations/{id}`, `PATCH /conversations/{id}/status`, `GET\|POST /conversations/{id}/messages`, `POST /ws-ticket`, `WS /ws/{conv_id}` | Authenticated conversation participants |
| **Mood** (`/mood`) | `GET /`, `POST /`, `GET /trend`, `DELETE /{entry_id}` | Student |
| **Assessments** (`/assessments`) | `GET /`, `GET /{assessment_id}`, `POST /{assessment_id}/submit`, `GET /results/my` | Open (`GET`); Student (`submit`, `results/my`) |
| **Resources** (`/resources`) | `GET /`, `GET /{resource_id}`, `GET /self-help`, `GET /self-help/{id}`, `POST /`, `DELETE /{id}` | Public (`GET`); Admin (`POST`, `DELETE`) |
| **Workshops** (`/workshops`) | `GET /`, `GET /{id}`, `POST\|DELETE /{id}/register`, `POST\|PATCH\|DELETE /` | Authenticated (`GET`); Student (register); Admin (CRUD) |
| **Trainings** (`/trainings`) | `GET /`, `GET /my-progress`, `POST /{id}/enrol`, `PATCH /{id}/progress`, `POST\|PATCH\|DELETE /` | Authenticated (`GET`); Student (enrol/progress); Admin (CRUD) |
| **Activities** (`/activities`) | `GET /my`, `GET /my/summary`, `PATCH /my/{id}/complete`, `POST /my/self-help`, `GET /my/achievements`, `GET /admin/stats`, `GET /admin/list`, `GET /admin/export-csv` | Student (`/my*`); Admin (`/admin/*`) |
| **Notifications** (`/notifications`) | `GET /`, `PATCH /{id}/read`, `PATCH /mark-all-read`, `POST /`, `DELETE /{id}` | Authenticated (`GET`/`read`/`DELETE` own); Admin (`POST /`) |
| **Analytics** (`/analytics`) | `GET /`, `GET /dashboard-stats`, `GET /monthly-engagement`, `GET /service-utilisation`, `GET /workshop-attendance`, `GET /training-progress`, `GET /wellbeing-domains` | Admin |
| **Admin** (`/admin`) | `GET /dashboard`, `GET\|POST /users`, `PATCH /users/{id}/status`, `DELETE /users/{id}`, `GET /audit-logs`, `GET /audit-logs/export-csv` | Admin |
| **Contact** (`/contact`) | `POST /` (rate-limited `5/min`), `GET /admin`, `GET\|PATCH /admin/{id}` | Public (`POST /`); Admin (`/admin*`) |

---

## 11. Project Directory Structure

```text
WELLORA/
├── .gitignore
├── FRONTEND_INTEGRATION.md
├── README.md
├── backend/
│   ├── .env.example
│   ├── README.md
│   ├── alembic.ini
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── alembic/
│   │   ├── env.py
│   │   ├── script.py.mako
│   │   └── versions/
│   │       ├── 0000_initial_schema.py
│   │       ├── 0001_add_contact_enquiries.py
│   │       └── 0002_add_counsellor_availability.py
│   ├── app/
│   │   ├── main.py
│   │   ├── api/v1/
│   │   │   ├── router.py
│   │   │   └── endpoints/         # 16 FastAPI endpoint modules
│   │   ├── core/                  # config.py, database.py, security.py, rate_limit.py
│   │   ├── dependencies/          # auth.py role guards
│   │   ├── models/                # 15 SQLAlchemy model modules (32 tables)
│   │   ├── schemas/               # Pydantic validation schemas
│   │   ├── services/              # availability_service.py, notification_service.py
│   │   └── utils/                 # audit.py, helpers.py
│   ├── scripts/
│   │   └── seed.py                # Idempotent development seed script
│   └── tests/                     # Pytest suite (13 test files, 90 tests)
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts
    ├── public/
    │   └── wellora-logo.svg
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── components/
        │   ├── common/            # AbstractVisual3D, MouseSpotlight, TiltCard, StatCard, ChartCard, DataTable, Modal, etc.
        │   ├── counsellor/        # AvailabilityManager.tsx
        │   ├── forms/             # FormInput.tsx
        │   └── layout/            # PublicNavbar, PublicFooter, DashboardHeader, Student/Counsellor/AdminSidebars
        ├── hooks/                 # useApi.ts, useChatSocket.ts
        ├── layouts/               # PublicLayout, StudentLayout, CounsellorLayout, AdminLayout
        ├── pages/
        │   ├── admin/             # AdminDashboard, UserManagement, ServicesManagement, ActivityMonitoring, Analytics, ContactEnquiries
        │   ├── auth/              # Login, Register, ForgotPassword
        │   ├── counsellor/        # CounsellorDashboard, Sessions, CounsellorChat, CounsellorCalendar, CounsellorProfile
        │   ├── public/            # Home, About, Services, Resources, Contact, HowItWorks, OurImpact
        │   ├── shared/            # Notifications, ProfileSettings
        │   └── student/           # StudentDashboard, LiveCounselling, ChatCounselling, FaceToFace, Appointments, SelfHelp, Assessments, Workshops, Trainings, MyActivities
        ├── routes/                # AppRouter.tsx, ProtectedRoute.tsx
        ├── services/              # apiClient.ts + 16 domain API service modules
        ├── store/                 # authStore.ts, activityStore.ts, notificationStore.ts, toastStore.ts
        ├── styles/                # index.css
        └── types/                 # index.ts
```

---

## 12. Installation and Setup Guide

### Prerequisites

- **Python 3.12**
- **Node.js 18+** and **npm**
- **MySQL 8.0+** (running locally or accessible via TCP)
- **Git**

### Step 1: Clone the Repository

```powershell
git clone https://github.com/Tanmaisutrave/WELLORA.git
cd WELLORA
```

### Step 2 & 3: Configure MySQL and Create the Database

Open MySQL CLI or Workbench and create the empty `wellora_db` database and user:

```sql
CREATE DATABASE wellora_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'wellora_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON wellora_db.* TO 'wellora_user'@'localhost';
FLUSH PRIVILEGES;
```

### Step 4: Configure Backend Environment Variables

**Windows PowerShell:**

```powershell
cd backend
Copy-Item .env.example .env
```

**Linux / macOS:**

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and set your `DB_USER`, `DB_PASSWORD`, `DB_NAME=wellora_db`, and a strong random `SECRET_KEY` (at least 32 characters).

### Step 5 & 6: Create Python Virtual Environment and Install Dependencies

**Windows PowerShell:**

```powershell
py -3.12 -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**Linux / macOS:**

```bash
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Step 7: Run Database Migrations

```powershell
alembic upgrade head
```

This creates all 33 MySQL tables (`32` WELLORA tables + `alembic_version`).

### Step 8: Seed Development Demo Data (Optional)

Ensure `SEED_ENABLED=true` in `backend/.env` (development only), then run from inside `backend/`:

```powershell
python -m scripts.seed
```

Seeded development accounts (`backend/scripts/seed.py`):

| Role | Email | Password |
|---|---|---|
| **Student** | `student@wellora.edu` | `Student@1234` |
| **Student** | `james.chen@wellora.edu` | `Student@1234` |
| **Counsellor** | `counsellor@wellora.edu` | `Counsel@1234` |
| **Counsellor** | `dr.okafor@wellora.edu` | `Counsel@1234` |
| **Admin** | `admin@wellora.edu` | `Admin@1234` |

### Step 9: Start the FastAPI Backend

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify:
- API Root: `http://localhost:8000/`
- Health Check: `http://localhost:8000/health`
- Swagger Docs: `http://localhost:8000/docs`

### Step 10 & 11: Install Frontend Dependencies and Configure API URL

Open a **second terminal**:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local   # Linux/macOS: cp .env.example .env.local
```

Verify `frontend/.env.local` points to your local backend:

```env
VITE_API_URL=http://localhost:8000/api/v1
```

### Step 12: Start the Vite Frontend Server

```powershell
npm run dev
```

Open **`http://localhost:5173/`** in your browser.

### Running Tests & Quality Checks

- **Backend tests (uses SQLite in-memory; no MySQL required):**
  ```powershell
  cd backend
  .\venv\Scripts\python.exe -m pytest
  ```
- **Frontend type-check, build, and lint:**
  ```powershell
  cd frontend
  npm run build
  npm run lint
  ```

---

## 13. Environment Variables

> **Security Rule:** Never commit `.env` or `.env.local` files containing real database passwords, JWT secrets, or SMTP credentials. `.gitignore` explicitly excludes them while preserving `.env.example` templates.

### Backend (`backend/.env.example`)

| Variable | Example / Placeholder | Description |
|---|---|---|
| `APP_NAME` | `"WELLORA API"` | OpenAPI application title |
| `APP_VERSION` | `"1.0.0"` | API version string |
| `ENVIRONMENT` | `development` | `development` or `production` (enforces non-default `SECRET_KEY` and `SEED_ENABLED=false` in production) |
| `SECRET_KEY` | `CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS` | HS256 JWT signing key |
| `ALGORITHM` | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Access token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token lifetime |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | MySQL host and port |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `wellora_user` / `CHANGE_THIS_DB_PASSWORD` / `wellora_db` | MySQL connection credentials |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `RATE_LIMIT_AUTH` / `RATE_LIMIT_API` | `10/minute` / `100/minute` | SlowAPI rate-limit rules |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`, `EMAIL_ENABLED` | `""`, `587`, `""`, `""`, `noreply@wellora.edu`, `false` | Optional SMTP configuration (disabled by default) |
| `SEED_ENABLED` | `true` | Enables `scripts/seed.py` in development only |

### Frontend (`frontend/.env.example`)

| Variable | Example | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000/api/v1` | FastAPI v1 base URL (WebSocket URL derives from this host) |

---

## 14. User Roles and Permissions

Role checks are enforced both in the React router (`ProtectedRoute.tsx`) and on every FastAPI endpoint (`backend/app/dependencies/auth.py`).

| Feature / Endpoint Capability | Student | Counsellor | Admin |
|---|:---:|:---:|:---:|
| Public pages (`/`, `/about`, `/services`, `/resources`, `/contact`, `/how-it-works`, `/impact`) | Yes | Yes | Yes |
| Student dashboard, mood tracking, assessments, self-help logging | Yes | No | No |
| Book & reschedule own counselling appointments | Yes | No | No |
| Cancel own appointments / sessions | Yes | Yes (assigned) | Yes |
| Confirm / complete appointments (`PATCH /appointments/{id}/status`) | No | Yes (assigned) | Yes |
| Real-time chat conversations (`GET /chat/conversations`, `WS`) | Yes (own) | Yes (assigned) | Yes (all — see Security notes) |
| Configure weekly availability & unavailable dates | No | Yes (own) | Yes (any counsellor) |
| Enrol in workshops & trainings / earn certificates | Yes | No | No (manages catalog) |
| Create, edit, archive workshops, trainings & resources | No | No | Yes |
| Manage users (create, activate/deactivate, delete) | No | No | Yes |
| Platform analytics, activity monitoring, audit logs & CSV export | No | No | Yes |
| Manage public contact enquiries (`GET/PATCH /contact/admin*`) | No | No | Yes |

---

## 15. Security and Privacy

### Implemented Protections

- **Password Security:** Passwords are hashed using **Argon2** via `passlib[argon2]`; plain-text passwords are never stored or returned.
- **JWT Token Lifecycle:** Short-lived access tokens (`60 min`) and DB-tracked refresh tokens (`7 days`) stored as **SHA-256 hashes** (`refresh_tokens`) with rotation on `/auth/refresh` and explicit revocation on logout/password reset.
- **Short-Lived WebSocket Tickets:** Chat WebSockets authenticate via 60-second single-conversation tickets (`POST /api/v1/chat/ws-ticket`), avoiding long-lived JWTs in WebSocket query strings.
- **Backend RBAC & Ownership Checks:** Endpoints enforce role guards and ownership checks (`student_id` / `counsellor_id`). Students cannot mark staff-verified activities (`is_self_reported=False`) complete.
- **Clinical Note Isolation:** `CounsellingSession.clinical_notes` is never serialized by `GET /counselling/sessions` or `/analytics/*`.
- **Production Safety Guardrails:** `Settings.validate_production_safety()` rejects default/short `SECRET_KEY` values, wildcard CORS `*` origins, and `SEED_ENABLED=true` when `ENVIRONMENT=production`.
- **Rate Limiting & Audit Logs:** SlowAPI limits public contact submissions (`5/minute`) and password-reset endpoints; `audit_logs` records logins, user lifecycle changes, appointment status updates, availability edits, and enquiry updates.

### Recommended Future Security Hardening (Identified During Code Review)

- Restrict `UserRole.ADMIN` access to private student–counsellor chat conversations (`backend/app/api/v1/endpoints/chat.py`) unless behind an explicit, justified, audited escalation workflow.
- Move persisted refresh tokens out of browser `localStorage` (`wellora-auth`) into `HttpOnly; Secure; SameSite` cookies.
- Apply SlowAPI rate limiting to `/auth/login` and `/auth/register`, enforce `notif_*` / `privacy_*` user flags in backend notification & analytics queries, and require authentication on `GET /api/v1/assessments/`.

---

## 16. Screenshots and Visual Documentation

> **Status:** No screenshot image files exist in `docs/screenshots/` yet. Place captured screenshots in `docs/screenshots/` using the filenames below to populate this gallery.

| Screen | Placeholder Path | Recommended Capture |
|---|---|---|
| **Home Page** | `docs/screenshots/01-home.png` | `1440×900` desktop hero + quick-access dock |
| **Login Page** | `docs/screenshots/02-login.png` | Role selector split editorial card |
| **Student Dashboard** | `docs/screenshots/03-student-dashboard.png` | Wellness Score ring, Today's Focus, Mood Trend chart |
| **Counsellor Dashboard** | `docs/screenshots/04-counsellor-dashboard.png` | KPI cards, Today's Sessions, Session Insights chart |
| **Admin Dashboard** | `docs/screenshots/05-admin-dashboard.png` | Platform Overview KPIs, engagement & utilisation charts |
| **Appointment Management** | `docs/screenshots/06-appointments.png` | Face-to-Face slot selector or My Appointments view |
| **Mood Tracking & Assessments** | `docs/screenshots/07-mood-assessments.png` | Daily mood logger + 17-day trend chart |
| **Analytics & Reports** | `docs/screenshots/08-admin-analytics.png` | Date-filtered analytics charts & wellbeing radar |

```markdown
<!-- Once captured into docs/screenshots/, uncomment or embed directly: -->
<!-- ![WELLORA Homepage](docs/screenshots/01-home.png) -->
```

---

## 17. Future Enhancements

The following capabilities are **planned enhancements** and are **not currently implemented** in the codebase:

- **WELLORA AI Companion:** Guardrailed conversational wellness assistant backed by a configured LLM provider (no LLM SDK or API key is configured in the current backend).
- **Crisis Support ("Get Help Now") Escalation Hub:** Dedicated urgent-help drawer with verified university/local crisis contacts and human escalation workflow.
- **WELLORA Focus Mode:** Pomodoro study timer, custom break intervals, and exam-stress breathing breaks.
- **Advanced Mood & Wellness Analytics:** Monthly mood calendar, stress/sleep/energy/workload check-ins, and personal goal milestones.
- **Personalized Wellness Journey:** Structured multi-stage progression and voluntary habit challenges.
- **Anonymous & Moderated Peer Support:** Anonymous wellness Q&A with reporting and moderation queues.
- **Smart Appointment Recommendations:** Specialisation matching, automated reminders, and pre-session preparation checklists.
- **Optional Voice Journaling:** Encrypted audio reflection storage and optional transcription with explicit consent and deletion controls.
- **Interactive Campus Wellness Map:** Geographic/accessible campus resource locator built on verified institutional data.
- **Wellness Campaigns & PWA Support:** Dedicated campaign discovery, event feedback, and offline-capable Progressive Web App packaging.

---

## 18. Contribution Guidelines

1. **Fork** the repository on GitHub.
2. **Clone** your fork locally:
   ```powershell
   git clone https://github.com/Tanmaisutrave/WELLORA.git
   ```
3. **Create a feature branch:**
   ```powershell
   git checkout -b feat/your-feature-name
   ```
4. **Make your changes** and ensure no `.env` files or secrets are staged.
5. **Run verification checks:**
   - Backend: `cd backend && .\venv\Scripts\python.exe -m pytest`
   - Frontend: `cd frontend && npm run build && npm run lint`
6. **Commit** with a clear message and **submit a Pull Request** targeting `main`.

---

## 19. Troubleshooting

| Issue | Likely Cause | Resolution |
|---|---|---|
| **MySQL connection refused / access denied** | MySQL service is stopped, `wellora_db` wasn't created, or `DB_USER`/`DB_PASSWORD` in `backend/.env` is wrong. | Start MySQL, verify `wellora_db` exists, and confirm `DB_HOST=localhost`, `DB_PORT=3306`, and credentials in `backend/.env`. |
| **Alembic migration error (`No module named app` or table exists)** | Command run outside `backend/` or schema mismatch. | Run `alembic upgrade head` from inside `backend/` with the virtual environment activated. |
| **Missing Python dependencies** | Global Python used instead of `backend/venv`. | Activate `.\venv\Scripts\Activate.ps1` (Windows) or `source venv/bin/activate` (Linux/macOS) and run `pip install -r requirements.txt`. |
| **`npm install` / Vite build error** | Incompatible Node.js version or stale cache. | Ensure Node.js 18+, run `npm install` inside `frontend/`, and verify `npm run build`. |
| **Port `8000` or `5173` already in use** | Another local process occupies the port. | Stop the conflicting process or pass `--port` to Uvicorn/Vite (and update `CORS_ORIGINS` / `VITE_API_URL` if the port changes). |
| **CORS error in browser console** | Origin mismatch (e.g., opening `127.0.0.1:5173` vs `localhost:5173`). | Ensure the exact frontend origin is included in `CORS_ORIGINS` inside `backend/.env`. |
| **401 Unauthorized / Login fails** | Database not seeded, wrong role tab selected, or expired session. | Run `python -m scripts.seed` inside `backend/`, verify seeded credentials, and ensure the matching role (`Student`/`Counsellor`/`Admin`) is selected. |
| **WebSocket fails to connect** | Backend not running or `VITE_API_URL` misconfigured. | Verify Uvicorn is running on port `8000` and `VITE_API_URL=http://localhost:8000/api/v1`. |

---

## 20. Project Status and License

- **Project Status:** Active development (`v1.0.0`). Core public pages, authentication, Student/Counsellor/Admin portals, MySQL schema (`33` tables), and backend test suite (`90` collected pytest tests) are implemented; production hardening items and AI/media extensions remain on the roadmap.
- **License:** No `LICENSE` file is currently present in this repository. Please contact the repository maintainer before redistributing or deploying commercially, or add an explicit open-source license file if desired.
