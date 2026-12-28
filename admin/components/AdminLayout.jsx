import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

const PAGE_TITLES = {
  '/admin': 'Dashboard Overview',
  '/admin/participants': 'Participant Management',
  '/admin/events': 'Chapters & Events Management',
  '/admin/images': 'Event Image Management',
  '/admin/enquiries': 'Enquiry Management',
  '/admin/accounts': 'Administrator Accounts',
  '/admin/logs': 'Activity Logs',
  '/admin/settings': 'Settings & Security',
};

export default function AdminLayout() {
  const { admin, isSuperAdmin, signOut, standalone, adminPath } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const publicSiteUrl = (import.meta.env.VITE_PUBLIC_SITE_URL || '').trim();

  const notify = (message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3800 ? null : prev));
    }, 4000);
  };

  const handleLogout = async () => {
    await signOut();
    navigate(adminPath('login'), { replace: true });
  };

  const normalizedRoute = standalone
    ? location.pathname === '/'
      ? '/admin'
      : `/admin${location.pathname}`
    : location.pathname;

  const currentTitle =
    PAGE_TITLES[normalizedRoute] ||
    (normalizedRoute.startsWith('/admin/participants/') ? 'Participant Details' : 'Admin Portal');

  const navItems = [
    { to: adminPath(''), label: 'Dashboard', end: true },
    { to: adminPath('participants'), label: 'Participants' },
    { to: adminPath('events'), label: 'Chapters & Events' },
    { to: adminPath('images'), label: 'Event Images' },
    { to: adminPath('enquiries'), label: 'Enquiries' },
    ...(isSuperAdmin ? [{ to: adminPath('accounts'), label: 'Admin Management' }] : []),
    { to: adminPath('logs'), label: 'Activity Logs' },
    { to: adminPath('settings'), label: 'Settings' },
  ];

  return (
    <div className="adm-shell">
      {sidebarOpen && (
        <div
          className="adm-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`adm-sidebar${sidebarOpen ? ' is-open' : ''}`} aria-label="Admin Navigation">
        <div className="adm-brand">
          <img src="/artful-logo.png" alt="ARTful Logo" className="adm-brand-logo" />
          <div>
            <div className="adm-brand-title">ARTful</div>
            <div className="adm-brand-sub">Admin Console</div>
          </div>
        </div>

        <nav className="adm-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `adm-nav-link${isActive ? ' is-active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="adm-sidebar-footer">
          {standalone && publicSiteUrl ? (
            <a
              href={publicSiteUrl}
              className="adm-nav-link adm-nav-secondary"
              target="_blank"
              rel="noreferrer"
            >
              View Public Site &rarr;
            </a>
          ) : !standalone ? (
            <Link to="/" className="adm-nav-link adm-nav-secondary">
              View Public Site &rarr;
            </Link>
          ) : null}
          <button type="button" className="adm-nav-link adm-nav-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-mobile-btn"
              onClick={() => setSidebarOpen((p) => !p)}
              aria-label="Toggle sidebar"
            >
              &#9776;
            </button>
            <div>
              <h1 className="adm-page-title">{currentTitle}</h1>
            </div>
          </div>

          <div className="adm-topbar-right">
            <div className="adm-profile-wrap">
              <button
                type="button"
                className="adm-profile-trigger"
                onClick={() => setProfileOpen((p) => !p)}
                aria-expanded={profileOpen}
              >
                <span className="adm-avatar">
                  {(admin?.full_name || admin?.email || 'A').slice(0, 1).toUpperCase()}
                </span>
                <span className="adm-profile-meta">
                  <strong>{admin?.full_name || admin?.email}</strong>
                  <span>{isSuperAdmin ? 'Super Admin' : 'Admin'}</span>
                </span>
              </button>

              {profileOpen && (
                <div className="adm-profile-menu" role="menu">
                  <div className="adm-profile-menu-head">
                    <div>{admin?.email}</div>
                    <span className="adm-role-chip">
                      {isSuperAdmin ? 'Super Admin' : 'Admin'}
                    </span>
                  </div>
                  <Link
                    to={adminPath('settings')}
                    className="adm-profile-menu-item"
                    onClick={() => setProfileOpen(false)}
                  >
                    Account Settings
                  </Link>
                  <button
                    type="button"
                    className="adm-profile-menu-item is-danger"
                    onClick={handleLogout}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {toast && (
          <div className={`adm-toast ${toast.tone === 'error' ? 'is-error' : 'is-success'}`} role="status">
            <span>{toast.message}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
              &times;
            </button>
          </div>
        )}

        <div className="adm-content">
          <Outlet context={{ notify }} />
        </div>
      </div>
    </div>
  );
}
