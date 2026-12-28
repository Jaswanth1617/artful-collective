import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

export default function AdminGuard({ children, requireSuperAdmin = false }) {
  const { admin, loading, adminPath } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="adm-loading-screen">
        <div className="adm-spinner" />
        <p>Verifying administrator session...</p>
      </div>
    );
  }

  if (!admin) {
    return <Navigate to={adminPath('login')} replace state={{ from: location.pathname }} />;
  }

  if (requireSuperAdmin && admin.role !== 'super_admin') {
    return <Navigate to={adminPath('')} replace />;
  }

  return children;
}
