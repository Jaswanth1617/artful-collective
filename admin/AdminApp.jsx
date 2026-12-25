import { Navigate, Route, Routes } from 'react-router-dom';
import './styles/admin.css';
import { AdminAuthProvider } from './context/AdminAuthContext';
import AdminGuard from './components/AdminGuard';
import AdminLayout from './components/AdminLayout';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminParticipantsPage from './pages/AdminParticipantsPage';
import AdminParticipantDetailPage from './pages/AdminParticipantDetailPage';
import AdminEventsPage from './pages/AdminEventsPage';
import AdminImagesPage from './pages/AdminImagesPage';
import AdminEnquiriesPage from './pages/AdminEnquiriesPage';
import AdminAccountsPage from './pages/AdminAccountsPage';
import AdminLogsPage from './pages/AdminLogsPage';
import AdminSettingsPage from './pages/AdminSettingsPage';

export default function AdminApp() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <AdminGuard>
              <AdminLayout />
            </AdminGuard>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="participants" element={<AdminParticipantsPage />} />
          <Route path="participants/:id" element={<AdminParticipantDetailPage />} />
          <Route path="events" element={<AdminEventsPage />} />
          <Route path="images" element={<AdminImagesPage />} />
          <Route path="enquiries" element={<AdminEnquiriesPage />} />
          <Route
            path="accounts"
            element={
              <AdminGuard requireSuperAdmin>
                <AdminAccountsPage />
              </AdminGuard>
            }
          />
          <Route path="logs" element={<AdminLogsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminAuthProvider>
  );
}
