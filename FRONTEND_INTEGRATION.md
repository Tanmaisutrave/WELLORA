# WELLORA – Frontend ↔ Backend Integration Guide

This document explains how to connect the existing React frontend mock data
to the real FastAPI backend without redesigning any existing pages.

---

## Step 1: Add environment variable

Create `frontend/.env.local`:

```
VITE_API_URL=http://localhost:8000/api/v1
```

## Step 2: Install axios

```powershell
cd frontend
npm install axios
```

---

## Step 3: Update the Zustand auth store

Replace the mock login in `src/store/authStore.ts` with real API calls:

```ts
import { authService } from '../services/authService';

// In the login action:
login: async (email, password, role) => {
  set({ isLoading: true });
  try {
    const data = await authService.login({ email, password, role });
    // Store tokens
    const stored = JSON.parse(localStorage.getItem('wellora-auth') || '{}');
    stored.state = { ...stored.state, accessToken: data.access_token, refreshToken: data.refresh_token };
    localStorage.setItem('wellora-auth', JSON.stringify(stored));
    set({ user: data.user, isAuthenticated: true, isLoading: false });
    return { success: true };
  } catch (err: any) {
    set({ isLoading: false });
    return { success: false, error: err.response?.data?.detail || 'Login failed' };
  }
},
```

---

## Step 4: Replace mock data page by page

Each page currently imports from `src/data/`. Replace those imports with
API service calls. The response shapes match the existing TypeScript interfaces.

### Mapping table

| Page | Current data import | Replace with |
|---|---|---|
| `StudentDashboard` | `mockAppointments`, `mockActivities` | `studentService.getDashboard()` |
| `Appointments` | `mockAppointments` | `appointmentService.list()` |
| `FaceToFace` | `mockCampusLocations`, `mockCounsellors` | `counsellorService.getLocations()`, `counsellorService.listAll()` |
| `ChatCounselling` | `mockConversations` | `GET /chat/conversations`, WebSocket `/chat/ws/{id}` |
| `LiveCounselling` | `mockCounsellors` | `GET /counselling/available-counsellors` |
| `SelfHelp` | `mockSelfHelpActivities` | `GET /resources/self-help` |
| `Assessments` | `mockMoodEntries`, `moodTrendData` | `GET /mood/`, `GET /mood/trend`, `GET /assessments/` |
| `Workshops` | `mockWorkshops` | `workshopService.list()` |
| `Trainings` | `mockTrainings`, `mockStudentTrainingProgress` | `trainingService.list()`, `trainingService.getMyProgress()` |
| `MyActivities` | `mockActivities`, `mockAchievements` | `activityService.getMyActivities()`, `activityService.getMyAchievements()` |
| `CounsellorDashboard` | `mockAppointments` | `counsellorService.getDashboard()` |
| `Sessions` | `mockAppointments` | `counsellorService.getSessions()` |
| `CounsellorChat` | `mockConversations` | Same as student chat, role-aware |
| `CounsellorCalendar` | `mockAppointments` | `counsellorService.getCalendar(month)` |
| `CounsellorProfile` | `mockCounsellors[0]` | `counsellorService.getProfile()` |
| `AdminDashboard` | `adminDashboardStats`, `monthlyEngagementData` | `analyticsService.getFullAnalytics()` |
| `UserManagement` | `mockStudents`, `mockCounsellors` | `adminService.listUsers()` |
| `ServicesManagement` | `mockWorkshops`, `mockTrainings` | `workshopService.list()`, `trainingService.list()` |
| `ActivityMonitoring` | `mockActivities` | `activityService.getAdminList()` |
| `Analytics` | all analytics exports | `analyticsService.getFullAnalytics()` |
| `Notifications` | `mockNotifications` | `notificationService.list()` |
| `ProfileSettings` | Zustand user | `authService.getMe()`, `studentService.updateProfile()` |

---

## Step 5: API response field mapping

The backend response field names match the frontend TypeScript interfaces directly.
Key mappings to be aware of:

| Frontend field | Backend field | Notes |
|---|---|---|
| `type` (Appointment) | `type` | Identical |
| `date` | `date` | Identical |
| `duration` | `duration` | Identical (duration_minutes renamed) |
| `registered` (Workshop) | `registered` | Identical (registered_count renamed) |
| `studentId` (Student) | `student_id` | camelCase ↔ snake_case handled by service layer |
| `availabilityStatus` | `availability_status` | |
| `readTime` (Resource) | `read_time` | |

---

## Step 6: WebSocket chat

Replace the simulated auto-reply in `ChatCounselling.tsx` with a real WebSocket:

```ts
const ws = new WebSocket(
  `ws://localhost:8000/api/v1/chat/ws/${conversationId}?token=${accessToken}`
);

ws.onmessage = (event) => {
  const { type, data } = JSON.parse(event.data);
  if (type === 'message') {
    // append data (ChatMessage shape) to local messages state
  }
};

// Send a message
ws.send(JSON.stringify({ type: 'message', content: messageText }));
```

---

## Step 7: CSV export

The backend streams CSV directly. Trigger download in the browser:

```ts
const blob = await activityService.exportCsv();
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'activities_export.csv';
a.click();
```

---

## Endpoints that need NO frontend change

These endpoints are purely backend-driven and have no current mock equivalent:
- Audit logs (`/admin/audit-logs`)
- Counselling clinical notes (never exposed to frontend)
- Token refresh (handled transparently by `apiClient.ts`)
- Achievement trigger evaluation (runs server-side on activity completion)
