import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { disciplines } from '../data/disciplines';
import { workshops } from '../data/workshops';
import { flagshipEvents } from '../data/events';
import { getChapterLabel } from '../data/chapters';
import { apiUrl, resolveMediaUrl } from '../utils/api';
import MediaSlideshow from '../components/MediaSlideshow';
import { UpcomingEventBadge } from '../components/ChapterUpcomingCallout';

export default function DetailPage({ kind }) {
  const { id } = useParams();
  const [fadedIn, setFadedIn] = useState(false);
  const [liveExisting, setLiveExisting] = useState([]);
  const [liveUpcoming, setLiveUpcoming] = useState([]);

  useEffect(() => {
    setFadedIn(false);
    const timer = setTimeout(() => setFadedIn(true), 60);
    return () => clearTimeout(timer);
  }, [kind, id]);

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/public/events'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setLiveExisting(data.existing_events || []);
        setLiveUpcoming(
          data.upcoming_events || (data.events || []).filter((ev) => ev.event_type === 'upcoming')
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const normalizedId = id?.padStart(2, '0');
  const chapterId =
    kind === 'discipline' ? 'chapter-01' : kind === 'workshop' ? 'chapter-02' : 'chapter-03';

  const resolved = useMemo(() => {
    let baseItem = null;
    let backTo = '/#disciplines';
    let backLabel = 'BACK TO DISCIPLINES';
    let baseGalleryTitle = 'Discipline Photos & Media';
    let baseTitle = '';
    let baseTag = '';
    let baseNum = '';

    if (kind === 'discipline') {
      baseItem = disciplines.find((d) => d.id === normalizedId || d.slug === id);
      backTo = '/#disciplines';
      backLabel = 'BACK TO DISCIPLINES';
      baseGalleryTitle = 'Discipline Photos & Media';
      if (baseItem) {
        baseTitle = baseItem.name;
        baseTag = baseItem.tag;
        baseNum = baseItem.id;
      }
    } else if (kind === 'workshop') {
      baseItem = workshops.find((w) => w.id === normalizedId || w.slug === id);
      backTo = '/#workshops';
      backLabel = 'BACK TO PROGRAMS';
      if (baseItem) {
        baseTitle = baseItem.title;
        baseTag = baseItem.detailTag;
        baseNum = baseItem.id;
        baseGalleryTitle = `Workshop Photos (${baseItem.media.length})`;
      }
    } else if (kind === 'event') {
      baseItem = flagshipEvents.find((ev) => ev.id === normalizedId || ev.slug === id);
      backTo = '/#flagship';
      backLabel = 'BACK TO EVENTS';
      if (baseItem) {
        baseTitle = baseItem.title;
        baseTag = baseItem.tag;
        baseNum = baseItem.id;
        baseGalleryTitle = `Event Photos (${baseItem.media.length})`;
      }
    }

    const dbMatch = liveExisting.find(
      (ev) =>
        ev.chapter === chapterId &&
        ((baseItem && ev.slug === baseItem.slug) ||
          ev.slug === id ||
          ev.item_number === normalizedId)
    );

    if (!baseItem && !dbMatch) {
      return { item: null, backTo, backLabel };
    }

    const uploadedMedia = (dbMatch?.images || []).map((img, i) => ({
      type: 'image',
      src: resolveMediaUrl(img.url),
      label: img.file_name || `Uploaded Photo ${i + 1}`,
    }));
    const fallbackMedia = baseItem?.media || (dbMatch?.cover_image_url
      ? [{ type: 'image', src: resolveMediaUrl(dbMatch.cover_image_url), label: dbMatch.title }]
      : []);
    const media = uploadedMedia.length > 0 ? uploadedMedia : fallbackMedia;

    const title = dbMatch?.title || baseTitle;
    const tag = dbMatch?.tag || baseTag || dbMatch?.category || 'PROGRAMME';
    const numStr = dbMatch?.item_number || baseNum || '01';
    const paragraphs = dbMatch?.description
      ? [dbMatch.description, ...(baseItem?.paragraphs?.slice(1) || [])]
      : baseItem?.paragraphs || [];

    return {
      item: {
        ...(baseItem || {}),
        slug: dbMatch?.slug || baseItem?.slug || id,
        title,
        tag,
        numStr,
        instructor: dbMatch?.instructor || baseItem?.instructor || 'ARTful Faculty',
        schedule: dbMatch?.schedule_label || baseItem?.schedule || 'Schedule on request',
        cohortLimit:
          dbMatch?.cohort_limit ||
          (dbMatch?.max_capacity != null ? `${dbMatch.max_capacity} participants` : null) ||
          baseItem?.cohortLimit ||
          'Open cohort',
        location: dbMatch?.venue || baseItem?.location || 'ARTful Collective, Chennai',
        paragraphs,
        media,
      },
      itemSlug: dbMatch?.slug || baseItem?.slug || id,
      title,
      tag,
      numStr,
      backTo,
      backLabel,
      galleryTitle:
        kind === 'workshop'
          ? `Workshop Photos (${media.length})`
          : kind === 'event'
          ? `Event Photos (${media.length})`
          : baseGalleryTitle,
    };
  }, [chapterId, id, kind, liveExisting, normalizedId]);

  const itemUpcoming = useMemo(() => {
    const targetSlug = (resolved.itemSlug || '').toLowerCase();
    return liveUpcoming.filter((ev) => {
      if (ev.chapter !== chapterId) return false;
      if (!ev.parent_slug) return true;
      return ev.parent_slug.toLowerCase() === targetSlug;
    });
  }, [chapterId, liveUpcoming, resolved.itemSlug]);

  useEffect(() => {
    if (resolved.title) {
      document.title = `${resolved.title} — Artful Collective`;
    }
  }, [resolved.title]);

  if (!resolved.item) {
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

  const { item, title, tag, numStr, backTo, backLabel, galleryTitle } = resolved;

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
              {itemUpcoming.length > 0 ? (
                <div
                  style={{
                    marginTop: '2rem',
                    border: '1px solid rgba(15, 29, 92, 0.16)',
                    background: 'rgba(255, 255, 255, 0.78)',
                    padding: '1.35rem',
                    borderRadius: '12px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'var(--color-pink)',
                      marginBottom: '0.25rem',
                    }}
                  >
                    {getChapterLabel(chapterId)} · {title}
                  </div>
                  <h4
                    style={{
                      fontFamily: 'var(--font-sans)',
                      color: 'var(--color-text-primary)',
                      marginBottom: '0.9rem',
                      fontWeight: 600,
                    }}
                  >
                    Upcoming Events
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {itemUpcoming.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.85rem 1rem',
                          borderRadius: '10px',
                          background: '#ffffff',
                          border: '1px solid rgba(15, 29, 92, 0.1)',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.85rem',
                            flex: '1 1 240px',
                          }}
                        >
                          {ev.cover_image_url && (
                            <img
                              src={ev.cover_image_url}
                              alt={ev.title}
                              style={{
                                width: '64px',
                                height: '64px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                flexShrink: 0,
                              }}
                            />
                          )}
                          <div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                              <strong style={{ color: 'var(--color-text-primary)' }}>{ev.title}</strong>
                              <UpcomingEventBadge />
                            </div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                              {[
                                ev.event_date,
                                [ev.start_time, ev.end_time].filter(Boolean).join(' – '),
                                ev.venue,
                                ev.instructor,
                                ev.cohort_limit,
                                ev.max_capacity != null
                                  ? `${Math.max(0, ev.max_capacity - (ev.registered_count || 0))} seats left`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ') || 'Schedule announced'}
                            </div>
                            {(ev.short_summary || ev.description) && (
                              <p
                                style={{
                                  margin: '0.35rem 0 0',
                                  fontSize: '0.85rem',
                                  color: 'var(--color-text-muted)',
                                }}
                              >
                                {ev.short_summary && ev.short_summary !== ev.description
                                  ? `${ev.short_summary}${ev.description ? ` — ${ev.description}` : ''}`
                                  : ev.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <Link to={`/enroll?event=${ev.id}`} className="btn btn-primary">
                          Register &rarr;
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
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
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
