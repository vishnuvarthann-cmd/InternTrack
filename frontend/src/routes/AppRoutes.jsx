import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';

import LoginPage from '../pages/auth/LoginPage';
import VerifyCertificatePage from '../pages/public/VerifyCertificatePage';

import AdminDashboard from '../pages/admin/AdminDashboard';
import StudentsPage from '../pages/admin/StudentsPage';
import StudentDetailPage from '../pages/admin/StudentDetailPage';
import ProgramsPage from '../pages/admin/ProgramsPage';
import ProgramDetailPage from '../pages/admin/ProgramDetailPage';
import BatchesPage from '../pages/admin/BatchesPage';
import MentorsPage from '../pages/admin/MentorsPage';
import CertificatesPage from '../pages/admin/CertificatesPage';
import ReportsPage from '../pages/admin/ReportsPage';
import AuditLogsPage from '../pages/admin/AuditLogsPage';

import MentorDashboard from '../pages/mentor/MentorDashboard';
import MentorInternsPage from '../pages/mentor/MentorInternsPage';

import StudentDashboard from '../pages/student/StudentDashboard';
import StudentProfilePage from '../pages/student/StudentProfilePage';
import StudentCertificatesPage from '../pages/student/StudentCertificatesPage';

import AttendancePage from '../pages/shared/AttendancePage';
import TasksPage from '../pages/shared/TasksPage';
import EvaluationsPage from '../pages/shared/EvaluationsPage';
import NotificationsPage from '../pages/shared/NotificationsPage';
import SettingsPage from '../pages/shared/SettingsPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-[#64748B]">Loading InternTrack...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}`} replace />;
  }
  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify" element={<VerifyCertificatePage />} />
      <Route path="/verify/:code" element={<VerifyCertificatePage />} />

      {/* Admin Routes */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentDetailPage />} />
        <Route path="programs" element={<ProgramsPage />} />
        <Route path="programs/:id" element={<ProgramDetailPage />} />
        <Route path="batches" element={<BatchesPage />} />
        <Route path="mentors" element={<MentorsPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="evaluations" element={<EvaluationsPage />} />
        <Route path="completion" element={<CertificatesPage defaultTab="approvals" />} />
        <Route path="certificates" element={<CertificatesPage defaultTab="certificates" />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Mentor Routes */}
      <Route path="/mentor" element={<ProtectedRoute allowedRoles={['mentor']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<MentorDashboard />} />
        <Route path="interns" element={<MentorInternsPage />} />
        <Route path="interns/:id" element={<StudentDetailPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="submissions" element={<TasksPage submissionsOnly />} />
        <Route path="evaluations" element={<EvaluationsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<SettingsPage />} />
      </Route>

      {/* Student Routes */}
      <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfilePage />} />
        <Route path="internship" element={<StudentProfilePage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="progress" element={<EvaluationsPage />} />
        <Route path="certificates" element={<StudentCertificatesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
