import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import './styles/admin.css';
import BackgroundGraphics from '../src/components/BackgroundGraphics';
import { AdminAuthProvider } from './context/AdminAuthContext';
import AdminGuard from './components/AdminGuard';
import AdminLayout from './components/AdminLayout';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

const AdminParticipantsPage = lazy(() => import('./pages/AdminParticipantsPage'));
const AdminParticipantDetailPage = lazy(() => import('./pages/AdminParticipantDetailPage'));
const AdminEventsPage = lazy(() => import('./pages/AdminEventsPage'));
const AdminImagesPage = lazy(() => import('./pages/AdminImagesPage'));
const AdminEnquiriesPage = lazy(() => import('./pages/AdminEnquiriesPage'));
const AdminAccountsPage = lazy(() => import('./pages/AdminAccountsPage'));
const AdminLogsPage = lazy(() => import('./pages/AdminLogsPage'));
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'));

function AdminPageFallback() {
  return (
    <div className="adm-panel">
      <p className="adm-muted">Loading section...</p>
    </div>
  );
}

export default function AdminApp({ standalone = false }) {
  const loginPath = standalone ? '/login' : '/admin/login';
  const rootPath = standalone ? '/' : '/admin';

  return (
    <AdminAuthProvider standalone={standalone}>
      <BackgroundGraphics />
      <Suspense fallback={<AdminPageFallback />}>
        <Routes>
          <Route path={loginPath} element={<AdminLoginPage />} />
          {standalone && (
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          )}
          <Route
            path={rootPath}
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
          <Route path="*" element={<Navigate to={rootPath} replace />} />
        </Routes>
      </Suspense>
    </AdminAuthProvider>
  );
}
