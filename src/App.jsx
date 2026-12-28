import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import Header, { scrollToSectionId } from './components/Header';
import Footer from './components/Footer';
import BackgroundGraphics from './components/BackgroundGraphics';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import TeamPage from './pages/TeamPage';
import GalleryPage from './pages/GalleryPage';
import ContactPage from './pages/ContactPage';
import EnrollPage from './pages/EnrollPage';
import DetailPage from './pages/DetailPage';
import { useLenisScroll } from './hooks/useLenisScroll';

const AdminApp = lazy(() => import('../admin/AdminApp'));

const ROUTE_TITLES = {
  '/': 'Artful Collective — Chennai, Tamil Nadu',
  '/about': 'About Us — Artful Collective',
  '/team': 'Our Team — Artful Collective',
  '/gallery': 'Gallery — Artful Collective Chennai',
  '/contact': 'Contact — Artful Collective',
  '/enroll': 'Enroll — Artful Collective',
};

function LegacyDetailRedirect({ kind }) {
  const { id } = useParams();
  return <Navigate to={`/${kind}/${id}`} replace />;
}

function ScrollAndTitleManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (ROUTE_TITLES[pathname]) {
      document.title = ROUTE_TITLES[pathname];
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith('/admin')) return undefined;

    if (hash) {
      const timer = setTimeout(() => {
        scrollToSectionId(hash);
      }, 60);
      return () => clearTimeout(timer);
    }

    if (window.lenisInstance) {
      window.lenisInstance.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    return undefined;
  }, [pathname, hash]);

  return null;
}

function PublicLayout({ children }) {
  const [scrollY, setScrollY] = useState(0);

  useLenisScroll({
    onScroll: (val) => setScrollY(val),
  });

  useEffect(() => {
    const handleNativeScroll = () => {
      if (!window.lenisInstance) {
        setScrollY(window.scrollY);
      }
    };
    window.addEventListener('scroll', handleNativeScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleNativeScroll);
  }, []);

  return (
    <>
      <BackgroundGraphics />
      <Header scrollY={scrollY} />
      <main>{children}</main>
      <Footer />
    </>
  );
}

function AppShell() {
  const { pathname } = useLocation();
  const isMainOnly = import.meta.env.MODE === 'main';
  const isAdminRoute = !isMainOnly && pathname.startsWith('/admin');

  return (
    <>
      <ScrollAndTitleManager />
      {isAdminRoute ? (
        <Suspense
          fallback={
            <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
              Loading Admin Portal...
            </div>
          }
        >
          <AdminApp />
        </Suspense>
      ) : (
        <PublicLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/index.html" element={<Navigate to="/" replace />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/about.html" element={<Navigate to="/about" replace />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/team.html" element={<Navigate to="/team" replace />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/gallery.html" element={<Navigate to="/gallery" replace />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/contact.html" element={<Navigate to="/contact" replace />} />
            <Route path="/enroll" element={<EnrollPage />} />
            <Route path="/enroll.html" element={<Navigate to="/enroll" replace />} />

            <Route path="/discipline/:id" element={<DetailPage kind="discipline" />} />
            <Route path="/workshop/:id" element={<DetailPage kind="workshop" />} />
            <Route path="/event/:id" element={<DetailPage kind="event" />} />

            <Route path="/discipline_:id" element={<LegacyDetailRedirect kind="discipline" />} />
            <Route path="/discipline_:id/index.html" element={<LegacyDetailRedirect kind="discipline" />} />
            <Route path="/workshop_:id" element={<LegacyDetailRedirect kind="workshop" />} />
            <Route path="/workshop_:id/index.html" element={<LegacyDetailRedirect kind="workshop" />} />
            <Route path="/event_:id" element={<LegacyDetailRedirect kind="event" />} />
            <Route path="/event_:id/index.html" element={<LegacyDetailRedirect kind="event" />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PublicLayout>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
