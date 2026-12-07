import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

export function scrollToSectionId(hashId) {
  const id = hashId.replace(/^#/, '');
  const target = document.getElementById(id);
  if (!target) return false;

  const header = document.getElementById('main-header');
  const headerHeight = header ? header.offsetHeight : 80;

  if (window.lenisInstance) {
    window.lenisInstance.scrollTo(target, {
      offset: -headerHeight,
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
  } else {
    const top = target.getBoundingClientRect().top + window.pageYOffset - headerHeight;
    window.scrollTo({ top, behavior: 'smooth' });
  }
  return true;
}

export default function Header({ scrollY = 0 }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';
  const isScrolled = !isHome || scrollY > 50;

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    if (window.lenisInstance) {
      if (mobileOpen) window.lenisInstance.stop();
      else window.lenisInstance.start();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleHashClick = (e, sectionId) => {
    e.preventDefault();
    setMobileOpen(false);
    if (isHome) {
      scrollToSectionId(sectionId);
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const handleLogoClick = (e) => {
    setMobileOpen(false);
    if (isHome) {
      e.preventDefault();
      if (window.lenisInstance) {
        window.lenisInstance.scrollTo(0, { duration: 1.0 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <header id="main-header" className={isScrolled ? 'scrolled' : ''}>
      <div className="header-container">
        <Link to="/" className="logo" id="header-logo" onClick={handleLogoClick}>
          <img src="/artful-logo.png" alt="Artful Collective Logo" className="logo-img" />
          <div className="logo-text">
            <span className="logo-title">A ARTFUL COLLECTIVE</span>
            <span className="logo-subtitle">CHENNAI · TAMIL NADU</span>
          </div>
        </Link>

        <nav className={`nav-menu${mobileOpen ? ' mobile-active' : ''}`} id="nav-links" aria-label="Main Navigation">
          <a href="/#impact" className="nav-item" onClick={(e) => handleHashClick(e, 'impact')}>
            Impact
          </a>
          <a href="/#disciplines" className="nav-item" onClick={(e) => handleHashClick(e, 'disciplines')}>
            Programs
          </a>
          <a href="/#pathways" className="nav-item" onClick={(e) => handleHashClick(e, 'pathways')}>
            Pathways
          </a>
          <NavLink
            to="/about"
            className={({ isActive }) => `nav-item${isActive ? ' active-nav' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            About
          </NavLink>
          <NavLink
            to="/team"
            className={({ isActive }) => `nav-item${isActive ? ' active-nav' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            Team
          </NavLink>
          <NavLink
            to="/gallery"
            className={({ isActive }) => `nav-item${isActive ? ' active-nav' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            Gallery
          </NavLink>
          <NavLink
            to="/contact"
            className={({ isActive }) => `nav-item${isActive ? ' active-nav' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            Contact
          </NavLink>
        </nav>

        <div className="enroll-action">
          <Link to="/enroll" className="enroll-btn" id="enroll-button" onClick={() => setMobileOpen(false)}>
            ENROLL
          </Link>
          <button
            type="button"
            className={`mobile-menu-toggle${mobileOpen ? ' active' : ''}`}
            id="mobile-toggle"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
