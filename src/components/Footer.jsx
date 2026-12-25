import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendSubscriptionNotification } from '../services/notificationApi';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribedEmail, setSubscribedEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setSubscribeError('');
    setIsSubscribing(true);
    try {
      await sendSubscriptionNotification({
        email: trimmed,
        source: typeof window !== 'undefined' ? window.location.pathname : '/',
      });
      setSubscribedEmail(trimmed);
      setEmail('');
    } catch (err) {
      console.error('Subscription notification failed:', err);
      setSubscribeError('Unable to subscribe right now. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <footer className="footer-section" id="footer">
      <div className="footer-decorations">
        <div className="footer-blob" />
        <svg
          className="footer-wave"
          width="400"
          height="200"
          viewBox="0 0 400 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M-50 100 C100 40, 200 160, 350 80 C400 60, 450 120, 500 100"
            stroke="rgba(15, 29, 92, 0.04)"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      <div className="container footer-container">
        <div className="footer-brand-column">
          <Link to="/" className="logo footer-logo">
            <img src="/artful-logo.png" alt="Artful Collective Logo" className="logo-img" />
            <div className="logo-text">
              <span className="logo-title">A ARTFUL COLLECTIVE</span>
              <span className="logo-subtitle">CHENNAI · TAMIL NADU</span>
            </div>
          </Link>
          <p className="footer-tagline">
            A multidisciplinary arts and cultural institute. Studio open by appointment, Tuesday through Saturday.
          </p>
          <form className="subscribe-form" id="subscribe-form" onSubmit={handleSubscribe}>
            <input
              type="email"
              placeholder="your@email.com"
              required
              aria-label="Email address for subscription"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-subscribe" disabled={isSubscribing}>
              {isSubscribing ? 'SENDING...' : 'SUBSCRIBE'}
            </button>
          </form>
          {subscribeError && (
            <p
              role="alert"
              style={{
                marginTop: '0.65rem',
                fontSize: '0.85rem',
                color: '#b42318',
                fontWeight: 500,
              }}
            >
              {subscribeError}
            </p>
          )}
          {subscribedEmail && (
            <p
              role="status"
              style={{
                marginTop: '0.65rem',
                fontSize: '0.85rem',
                color: 'var(--color-teal)',
                fontWeight: 500,
              }}
            >
              Thank you for subscribing, {subscribedEmail}!
            </p>
          )}
        </div>

        <div className="footer-links-grid">
          <div className="footer-link-col">
            <h4 className="footer-col-title">VISIT</h4>
            <address className="footer-address">
              No. 14, Cathedral Road
              <br />
              Gopalapuram, Chennai 600 086
              <br />
              Tamil Nadu, India
            </address>
          </div>
          <div className="footer-link-col">
            <h4 className="footer-col-title">CONTACT</h4>
            <a href="mailto:hello@artfulcollective.in" className="footer-contact-link">
              hello@artfulcollective.in
            </a>
            <a href="tel:+914400000000" className="footer-contact-link">
              +91 44 0000 0000
            </a>
          </div>
          <div className="footer-link-col" id="journal">
            <h4 className="footer-col-title">FOLLOW</h4>
            <a
              href="https://www.instagram.com/aartfulcollective?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw=="
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-link"
            >
              Instagram
            </a>
            <Link to="/gallery" className="footer-social-link">
              Gallery
            </Link>
            <Link to="/about" className="footer-social-link">
              About Us
            </Link>
          </div>
        </div>
      </div>

      <div className="container footer-bottom">
        <span className="copyright">&copy; MMXXVI · A ARTFUL COLLECTIVE</span>
        <span className="signature">Made with patience.</span>
      </div>
    </footer>
  );
}
