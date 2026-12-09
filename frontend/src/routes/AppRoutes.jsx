import { Navigate, Route, Routes } from 'react-router-dom';
import AuditLogsPage from '../pages/AuditLogsPage';
import DashboardPage from '../pages/DashboardPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import MyDocumentsPage from '../pages/MyDocumentsPage';
import ProfileSettingsPage from '../pages/ProfileSettingsPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import ShareDocumentPage from '../pages/ShareDocumentPage';
import SharedWithMePage from '../pages/SharedWithMePage';
import SignUpPage from '../pages/SignUpPage';
import UploadDocumentPage from '../pages/UploadDocumentPage';
import ProtectedRoute from './ProtectedRoute';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected Routes (verified via GET /api/auth/me) */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/documents" element={<MyDocumentsPage />} />
        <Route path="/shared-with-me" element={<SharedWithMePage />} />
        <Route path="/upload" element={<UploadDocumentPage />} />
        <Route path="/share" element={<ShareDocumentPage />} />
        <Route path="/audit-logs" element={<AuditLogsPage />} />
        <Route path="/settings" element={<ProfileSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
