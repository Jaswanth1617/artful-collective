import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { disciplines } from '../data/disciplines';
import { workshops } from '../data/workshops';
import { flagshipEvents } from '../data/events';
import MediaSlideshow from '../components/MediaSlideshow';

export default function DetailPage({ kind }) {
  const { id } = useParams();
  const [fadedIn, setFadedIn] = useState(false);

  useEffect(() => {
    setFadedIn(false);
    const timer = setTimeout(() => setFadedIn(true), 60);
    return () => clearTimeout(timer);
  }, [kind, id]);

  const normalizedId = id?.padStart(2, '0');
  let item = null;
  let backTo = '/#disciplines';
  let backLabel = 'BACK TO DISCIPLINES';
  let galleryTitle = 'Discipline Photos & Media';
  let title = '';
  let tag = '';
  let numStr = '';

  if (kind === 'discipline') {
    item = disciplines.find((d) => d.id === normalizedId || d.slug === id);
    backTo = '/#disciplines';
    backLabel = 'BACK TO DISCIPLINES';
    galleryTitle = 'Discipline Photos & Media';
    if (item) {
      title = item.name;
      tag = item.tag;
      numStr = item.id;
    }
  } else if (kind === 'workshop') {
    item = workshops.find((w) => w.id === normalizedId || w.slug === id);
    backTo = '/#workshops';
    backLabel = 'BACK TO PROGRAMS';
    if (item) {
      title = item.title;
      tag = item.detailTag;
      numStr = item.id;
      galleryTitle = `Workshop Photos (${item.media.length})`;
    }
  } else if (kind === 'event') {
    item = flagshipEvents.find((ev) => ev.id === normalizedId || ev.slug === id);
    backTo = '/#flagship';
    backLabel = 'BACK TO EVENTS';
    if (item) {
      title = item.title;
      tag = item.tag;
      numStr = item.id;
      galleryTitle = `Event Photos (${item.media.length})`;
    }
  }

  useEffect(() => {
    if (title) {
      document.title = `${title} — Artful Collective`;
    }
  }, [title]);

  if (!item) {
    return (
      <section className="section workshops-section" style={{ paddingTop: '12rem', textAlign: 'center' }}>
        <div className="container">
          <h2 className="section-title">Program not found</h2>
          <p className="section-desc" style={{ margin: '1rem auto 2rem' }}>
            The requested program or event could not be found.
          </p>
          <Link to="/" className="btn btn-primary">
            Return Home &rarr;
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section workshops-section" style={{ paddingTop: '10rem' }}>
      <div className={`workshop-detail-container container${fadedIn ? ' fade-in' : ''}`}>
        <Link to={backTo} className="back-to-workshops-btn" aria-label={backLabel}>
          <svg
            className="back-arrow-icon"
            width="20"
            height="16"
            viewBox="0 0 20 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M19 8H1M1 8L8 15M1 8L8 1"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{backLabel}</span>
        </Link>

        <div className="workshop-detail-grid">
          <MediaSlideshow media={item.media} title={title} galleryTitle={galleryTitle} />

          <div className="workshop-detail-content">
            <div className="workshop-detail-header">
              <span className="workshop-tag">{tag}</span>
              <span className="workshop-num">{numStr}</span>
            </div>
            <h2 className="workshop-detail-title">{title}</h2>

            <div className="workshop-detail-meta-panel">
              <div className="meta-item">
                <span className="meta-label">INSTRUCTOR</span>
                <span className="meta-value">{item.instructor}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">SCHEDULE</span>
                <span className="meta-value">{item.schedule}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">COHORT LIMIT</span>
                <span className="meta-value">{item.cohortLimit}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">LOCATION</span>
                <span className="meta-value">{item.location}</span>
              </div>
            </div>

            <div className="workshop-detail-desc">
              {item.quote && (
                <blockquote className="highlighted-quote">
                  <span className="quote-mark">“</span>
                  {item.quote}
                  <span className="quote-mark">”</span>
                </blockquote>
              )}

              {item.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}

              {item.highlights && item.highlights.length > 0 && (
                <div className="flagship-details">
                  <h5>{item.highlightsHeading}</h5>
                  <ul className="flagship-list" style={{ gridTemplateColumns: '1fr' }}>
                    {item.highlights.map((hl) => (
                      <li key={hl}>{hl}</li>
                    ))}
                  </ul>
                </div>
              )}

              {item.closingParagraph && <p>{item.closingParagraph}</p>}
            </div>

            <div className="workshop-detail-actions" id="detail-actions">
              <div
                style={{
                  marginTop: '2rem',
                  border: '1px dashed rgba(15, 29, 92, 0.2)',
                  padding: '1.5rem',
                  borderRadius: '8px',
                  textAlign: 'center',
                }}
              >
                <h4
                  style={{
                    fontFamily: 'var(--font-sans)',
                    color: 'var(--color-text-primary)',
                    marginBottom: '0.5rem',
                    fontWeight: 600,
                  }}
                >
                  Upcoming Events
                </h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', margin: 0 }}>
                  Schedule to be announced soon. Stay tuned!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
