# WELLORA

WELLORA is a responsive frontend demonstration for a university mental health and wellbeing platform. It includes a public website, role-based student, counsellor, and university administrator portals, and shared notification/profile experiences.

## Technology

- React 18 and TypeScript
- Vite
- Tailwind CSS
- React Router DOM
- Zustand with localStorage persistence
- React Hook Form and Zod
- Recharts
- Framer Motion
- Lucide React
- date-fns

## Run locally

```powershell
cd "D:\3rd year 2nd sem\serviousnow project\wellora"
npm install
npm run dev
```

Production build:

```powershell
npm run build
npm run preview
```

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Student | student@wellora.edu | student123 |
| Counsellor | counsellor@wellora.edu | counsellor123 |
| Admin | admin@wellora.edu | admin123 |

The login page provides buttons that automatically fill each demo account.

## Main routes

- Public: `/`, `/about`, `/services`, `/resources`, `/contact`
- Auth: `/login`, `/login/counsellor`, `/login/admin`, `/register`, `/forgot-password`
- Student: `/student/dashboard`, `/student/live-counselling`, `/student/chat`, `/student/face-to-face`, `/student/appointments`, `/student/self-help`, `/student/assessments`, `/student/workshops`, `/student/trainings`, `/student/activities`, `/student/notifications`, `/student/settings`
- Counsellor: `/counsellor/dashboard`, `/counsellor/sessions`, `/counsellor/chat`, `/counsellor/calendar`, `/counsellor/profile`, `/counsellor/notifications`, `/counsellor/settings`
- Admin: `/admin/dashboard`, `/admin/users`, `/admin/services`, `/admin/activities`, `/admin/analytics`, `/admin/notifications`, `/admin/settings`

## Features

- Role-protected navigation and separate portal layouts
- Public programme, resource, contact, and emergency-support pages
- Counselling workflows, appointment management, chat demos, workshops, and specialised trainings
- Mood tracking, assessments, progress charts, and persistent student activity completion
- University activity monitoring and aggregate analytics
- Working CSV exports
- Notifications, profile settings, responsive navigation, modals, confirmations, and toast feedback

## Demo limitations

Authentication is frontend-only and is not production security. Counselling exchanges, appointments, users, programmes, and analytics use mock data and should not be treated as real clinical or emergency services. Sensitive clinical content is intentionally kept outside administrator and aggregate activity views.

The application persists demo authentication and activity updates in browser localStorage. A real deployment should replace mock services and Zustand demo state with authenticated backend APIs, server-side role enforcement, secure session handling, and clinical privacy controls.
