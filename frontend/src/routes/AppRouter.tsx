import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts & Guards (kept eager so route protection & shell never stall)
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { CounsellorLayout } from '../layouts/CounsellorLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';

// Eager entry pages
import { Home } from '../pages/public/Home';
import { Login } from '../pages/auth/Login';

// Lazy-loaded Public & Auth pages
const About = lazy(() => import('../pages/public/About').then((m) => ({ default: m.About })));
const Services = lazy(() => import('../pages/public/Services').then((m) => ({ default: m.Services })));
const Resources = lazy(() => import('../pages/public/Resources').then((m) => ({ default: m.Resources })));
const Contact = lazy(() => import('../pages/public/Contact').then((m) => ({ default: m.Contact })));
const HowItWorks = lazy(() => import('../pages/public/HowItWorks').then((m) => ({ default: m.HowItWorks })));
const OurImpact = lazy(() => import('../pages/public/OurImpact').then((m) => ({ default: m.OurImpact })));
const Register = lazy(() => import('../pages/auth/Register').then((m) => ({ default: m.Register })));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword').then((m) => ({ default: m.ForgotPassword })));

// Lazy-loaded Student portal pages
const StudentDashboard = lazy(() => import('../pages/student/StudentDashboard').then((m) => ({ default: m.StudentDashboard })));
const LiveCounselling = lazy(() => import('../pages/student/LiveCounselling').then((m) => ({ default: m.LiveCounselling })));
const ChatCounselling = lazy(() => import('../pages/student/ChatCounselling').then((m) => ({ default: m.ChatCounselling })));
const FaceToFace = lazy(() => import('../pages/student/FaceToFace').then((m) => ({ default: m.FaceToFace })));
const Appointments = lazy(() => import('../pages/student/Appointments').then((m) => ({ default: m.Appointments })));
const SelfHelp = lazy(() => import('../pages/student/SelfHelp').then((m) => ({ default: m.SelfHelp })));
const Assessments = lazy(() => import('../pages/student/Assessments').then((m) => ({ default: m.Assessments })));
const Workshops = lazy(() => import('../pages/student/Workshops').then((m) => ({ default: m.Workshops })));
const Trainings = lazy(() => import('../pages/student/Trainings').then((m) => ({ default: m.Trainings })));
const MyActivities = lazy(() => import('../pages/student/MyActivities').then((m) => ({ default: m.MyActivities })));

// Lazy-loaded Counsellor portal pages
const CounsellorDashboard = lazy(() => import('../pages/counsellor/CounsellorDashboard').then((m) => ({ default: m.CounsellorDashboard })));
const Sessions = lazy(() => import('../pages/counsellor/Sessions').then((m) => ({ default: m.Sessions })));
const CounsellorChat = lazy(() => import('../pages/counsellor/CounsellorChat').then((m) => ({ default: m.CounsellorChat })));
const CounsellorCalendar = lazy(() => import('../pages/counsellor/CounsellorCalendar').then((m) => ({ default: m.CounsellorCalendar })));
const CounsellorProfile = lazy(() => import('../pages/counsellor/CounsellorProfile').then((m) => ({ default: m.CounsellorProfile })));

// Lazy-loaded Admin portal pages
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const UserManagement = lazy(() => import('../pages/admin/UserManagement').then((m) => ({ default: m.UserManagement })));
const ServicesManagement = lazy(() => import('../pages/admin/ServicesManagement').then((m) => ({ default: m.ServicesManagement })));
const ActivityMonitoring = lazy(() => import('../pages/admin/ActivityMonitoring').then((m) => ({ default: m.ActivityMonitoring })));
const Analytics = lazy(() => import('../pages/admin/Analytics').then((m) => ({ default: m.Analytics })));
const ContactEnquiries = lazy(() => import('../pages/admin/ContactEnquiries').then((m) => ({ default: m.ContactEnquiries })));

// Lazy-loaded Shared portal pages
const Notifications = lazy(() => import('../pages/shared/Notifications').then((m) => ({ default: m.Notifications })));
const ProfileSettings = lazy(() => import('../pages/shared/ProfileSettings').then((m) => ({ default: m.ProfileSettings })));

const RouteFallback: React.FC = () => (
  <div className="p-6 max-w-6xl mx-auto">
    <LoadingSkeleton rows={5} />
  </div>
);

export const AppRouter: React.FC = () => (
  <Suspense fallback={<RouteFallback />}>
    <Routes>
    {/* Public */}
    <Route element={<PublicLayout />}>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/services" element={<Services />} />
      <Route path="/resources" element={<Resources />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/impact" element={<OurImpact />} />
    </Route>

    {/* Auth */}
    <Route path="/login" element={<Login defaultRole="student" />} />
    <Route path="/login/counsellor" element={<Login defaultRole="counsellor" />} />
    <Route path="/login/admin" element={<Login defaultRole="admin" />} />
    <Route path="/register" element={<Register />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />

    {/* Student portal */}
    <Route
      element={
        <ProtectedRoute allowedRoles={['student']}>
          <StudentLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/student/dashboard" element={<StudentDashboard />} />
      <Route path="/student/live-counselling" element={<LiveCounselling />} />
      <Route path="/student/chat" element={<ChatCounselling />} />
      <Route path="/student/face-to-face" element={<FaceToFace />} />
      <Route path="/student/appointments" element={<Appointments />} />
      <Route path="/student/self-help" element={<SelfHelp />} />
      <Route path="/student/assessments" element={<Assessments />} />
      <Route path="/student/workshops" element={<Workshops />} />
      <Route path="/student/trainings" element={<Trainings />} />
      <Route path="/student/activities" element={<MyActivities />} />
      <Route path="/student/notifications" element={<Notifications />} />
      <Route path="/student/settings" element={<ProfileSettings />} />
    </Route>

    {/* Counsellor portal */}
    <Route
      element={
        <ProtectedRoute allowedRoles={['counsellor']}>
          <CounsellorLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/counsellor/dashboard" element={<CounsellorDashboard />} />
      <Route path="/counsellor/sessions" element={<Sessions />} />
      <Route path="/counsellor/chat" element={<CounsellorChat />} />
      <Route path="/counsellor/calendar" element={<CounsellorCalendar />} />
      <Route path="/counsellor/profile" element={<CounsellorProfile />} />
      <Route path="/counsellor/notifications" element={<Notifications />} />
      <Route path="/counsellor/settings" element={<ProfileSettings />} />
    </Route>

    {/* Admin portal */}
    <Route
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout />
        </ProtectedRoute>
      }
    >
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/users" element={<UserManagement />} />
      <Route path="/admin/services" element={<ServicesManagement />} />
      <Route path="/admin/activities" element={<ActivityMonitoring />} />
      <Route path="/admin/analytics" element={<Analytics />} />
      <Route path="/admin/enquiries" element={<ContactEnquiries />} />
      <Route path="/admin/notifications" element={<Notifications />} />
      <Route path="/admin/settings" element={<ProfileSettings />} />
    </Route>

    {/* Fallback */}
    <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);
