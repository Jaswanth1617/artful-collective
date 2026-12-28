import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { heroArches, homeDisciplines } from '../data/disciplines';
import { workshops } from '../data/workshops';
import { flagshipEvents } from '../data/events';
import { heroStats, impactMarqueeStats, pathways } from '../data/impact';
import { apiUrl, resolveMediaUrl } from '../utils/api';
import { scrollToSectionId } from '../components/Header';
import StatCounter from '../components/StatCounter';
import { DisciplineBadgeIcon, FlagshipTagIcon, ImpactIcon } from '../components/Icons';
import ChapterUpcomingCallout, { UpcomingEventBadge } from '../components/ChapterUpcomingCallout';
import { useRevealObserver } from '../hooks/useRevealObserver';

function ImpactMarqueeGroup({ hidden = false }) {
  return (
    <div className="community-feature-grid community-marquee-group" aria-hidden={hidden || undefined}>
      {impactMarqueeStats.map((stat) => (
        <article key={stat.id} className="community-feature-card">
          <div className="community-card-media">
            <img
              src={stat.image}
              alt={hidden ? '' : stat.alt}
              className="community-card-photo"
              style={{ objectPosition: stat.objectPosition }}
            />
          </div>
          <div className="community-card-body">
            <div className="community-card-top">
              <div className={`feature-icon-box ${stat.iconBgClass}`}>
                <ImpactIcon type={stat.iconType} />
              </div>
              <h4 className="feature-card-title">
                <StatCounter target={stat.target} suffix={stat.suffix} />
                {stat.labelAfter || ''}
              </h4>
            </div>
            <p className="feature-card-desc">{stat.desc}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function HomePage() {
  const [existingChapterEvents, setExistingChapterEvents] = useState([]);
  const [upcomingChapterEvents, setUpcomingChapterEvents] = useState([]);
  const [loadedFromApi, setLoadedFromApi] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/public/events'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setExistingChapterEvents(data.existing_events || []);
        setUpcomingChapterEvents(
          data.upcoming_events || (data.events || []).filter((ev) => ev.event_type === 'upcoming')
        );
        setLoadedFromApi(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const displayedDisciplines = useMemo(() => {
    if (!loadedFromApi || existingChapterEvents.length === 0) return homeDisciplines;
    const ch1 = existingChapterEvents.filter(
      (ev) => ev.chapter === 'chapter-01' && ev.slug !== 'therukoothu'
    );
    if (ch1.length === 0) return homeDisciplines;
    const staticBySlug = Object.fromEntries(homeDisciplines.map((d) => [d.slug, d]));
    return ch1.map((ev, idx) => {
      const base = staticBySlug[ev.slug] || {};
      const lines = ev.short_summary
        ? ev.short_summary.split('\n').filter(Boolean)
        : base.taglineLines || [ev.schedule_label || ev.venue || 'Practice'];
      return {
        id: base.id || ev.slug,
        num: base.num || idx + 1,
        slug: ev.slug,
        name: ev.title,
        themeClass: base.themeClass || 'theme-indigo',
        cardImage: resolveMediaUrl(ev.cover_image_url) || base.cardImage || '/theatre1.JPG',
        taglineLines: lines,
      };
    });
  }, [existingChapterEvents, loadedFromApi]);

  const displayedWorkshops = useMemo(() => {
    if (!loadedFromApi || existingChapterEvents.length === 0) return workshops;
    const ch2 = existingChapterEvents.filter((ev) => ev.chapter === 'chapter-02');
    if (ch2.length === 0) return workshops;
    const staticBySlug = Object.fromEntries(workshops.map((w) => [w.slug, w]));
    return ch2.map((ev, idx) => {
      const base = staticBySlug[ev.slug] || {};
      return {
        id: ev.item_number || base.id || String(idx + 1).padStart(2, '0'),
        num: base.num || idx + 1,
        slug: ev.slug,
        title: ev.title,
        cardTag: ev.tag || base.cardTag || ev.category || 'WORKSHOP',
        cardSchedule: ev.short_summary || base.cardSchedule || ev.schedule_label || 'Weekend / Evening',
      };
    });
  }, [existingChapterEvents, loadedFromApi]);

  const displayedFlagshipEvents = useMemo(() => {
    if (!loadedFromApi || existingChapterEvents.length === 0) return flagshipEvents;
    const ch3 = existingChapterEvents.filter((ev) => ev.chapter === 'chapter-03');
    if (ch3.length === 0) return flagshipEvents;
    const staticBySlug = Object.fromEntries(flagshipEvents.map((f) => [f.slug, f]));
    return ch3.map((ev, idx) => {
      const base = staticBySlug[ev.slug] || {};
      return {
        id: base.id || ev.slug,
        num: base.num || idx + 1,
        slug: ev.slug,
        title: ev.title,
        tag: ev.tag || base.tag || ev.category || 'EVENT',
        tagVariant: base.tagVariant || 'amber',
        cardDesc: ev.short_summary || base.cardDesc || ev.description || '',
        cardImage: resolveMediaUrl(ev.cover_image_url) || base.cardImage || '/I have a dream/IMG_8019.JPG',
        cardObjectPosition: base.cardObjectPosition || 'center center',
      };
    });
  }, [existingChapterEvents, loadedFromApi]);

  const displayedPathways = useMemo(() => {
    if (!loadedFromApi || existingChapterEvents.length === 0) return pathways;
    const ch4 = existingChapterEvents.filter((ev) => ev.chapter === 'chapter-04');
    if (ch4.length === 0) return pathways;
    const staticBySlug = Object.fromEntries(
      pathways.map((p) => [`pathway-${p.title.toLowerCase()}`, p])
    );
    return ch4.map((ev) => {
      const base = staticBySlug[ev.slug] || {};
      return {
        slug: ev.slug,
        title: ev.title,
        age: ev.tag || ev.schedule_label || base.age || '',
        desc: ev.description || base.desc || '',
        goals: ev.short_summary || base.goals || '',
      };
    });
  }, [existingChapterEvents, loadedFromApi]);

  const upcomingByChapter = useMemo(() => {
    const grouped = {
      'chapter-01': [],
      'chapter-02': [],
      'chapter-03': [],
      'chapter-04': [],
    };
    for (const ev of upcomingChapterEvents) {
      if (grouped[ev.chapter]) {
        grouped[ev.chapter].push(ev);
      }
    }
    return grouped;
  }, [upcomingChapterEvents]);

  useRevealObserver(`home-${existingChapterEvents.length}-${upcomingChapterEvents.length}`);

  return (
    <>
      {/* Hero Section */}
      <section className="hero-section" id="hero">
        <div className="hero-container container grid-hero">
          <div className="hero-top-info">
            <span className="est-tag reveal-item">EST · CHENNAI · MMXXVI</span>
            <h1 className="hero-title reveal-item">
              A house for <span className="italic-serif">the artful</span>
              <br />
              &amp; the curious.
            </h1>

            <div className="hero-scroll-content">
              <p className="hero-desc reveal-item">
                A multidisciplinary arts and cultural institute rooted in Tamil Nadu — cultivating theatre, movement, image
                and word through patient practice and shared inquiry.
              </p>

              <div className="hero-actions reveal-item">
                <a
                  href="#disciplines"
                  className="btn btn-primary"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSectionId('disciplines');
                  }}
                >
                  EXPLORE PROGRAMS &rarr;
                </a>
              </div>
            </div>
          </div>

          <div className="hero-showcase reveal-item">
            <div className="hero-arches" aria-label="Featured Art Disciplines">
              {heroArches.map((arch) => (
                <Link
                  key={arch.disciplineId}
                  to={`/discipline/${arch.disciplineId}`}
                  className={`hero-arch ${arch.sizeClass}`}
                >
                  <div className="hero-arch-frame">
                    <img
                      src={arch.src}
                      alt={arch.alt}
                      className="hero-arch-img"
                      style={{ objectPosition: arch.objectPosition }}
                    />
                    <span className="hero-arch-pill">{arch.name}</span>
                  </div>
                </Link>
              ))}
            </div>

            <div className="stats-grid hero-stats-bar">
              {heroStats.map((stat) => (
                <div key={stat.label} className="stat-card">
                  <StatCounter target={stat.target} decimals={stat.decimals} suffix={stat.suffix} />
                  <span className="stat-label">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section: Our Impact */}
      <section className="section impact-section community-connect-section" id="impact">
        <div className="container community-connect-grid">
          <div className="community-left-col reveal-item">
            <span className="community-pill-badge">OUR IMPACT</span>
            <h2 className="community-main-title">
              Numbers that
              <span className="community-title-accent">tell our story.</span>
            </h2>
            <p className="community-desc">
              Over a decade of patient practice, deep community engagement, and transformative arts education across Tamil Nadu and India.
            </p>

            <div className="community-marquee-viewport">
              <div className="community-marquee-track">
                <ImpactMarqueeGroup />
                <ImpactMarqueeGroup hidden />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Twelve Disciplines */}
      <section className="section disciplines-section" id="disciplines">
        <div className="disciplines-container">
          <div className="disciplines-header reveal-item">
            <span className="section-tag">CHAPTER · 01</span>
            <h2 className="section-title">
              Twelve disciplines,
              <br />
              <span className="italic-serif">one practice.</span>
            </h2>
            <p className="section-desc">
              From the rhythm of Paraiyattam to the discipline of Silambattam — our programs draw equally from
              inherited tradition and contemporary inquiry.
            </p>
            <ChapterUpcomingCallout events={upcomingByChapter['chapter-01']} compact />
          </div>

          <div className="disciplines-grid">
            {displayedDisciplines.map((d) => {
              const hasTargetedUpcoming = upcomingByChapter['chapter-01'].some(
                (ev) => ev.parent_slug && ev.parent_slug.toLowerCase() === (d.slug || '').toLowerCase()
              );
              return (
                <Link
                  key={d.slug || d.id}
                  to={`/discipline/${d.id}`}
                  className={`discipline-card ${d.themeClass} reveal-item`}
                  id={`discipline-${d.num}`}
                >
                  <div className="card-media-side">
                    <div className="card-media-bg" />
                    <img src={d.cardImage} alt={d.name} className="card-media-img" />
                  </div>
                  <div className="card-info-side">
                    <div className="card-badge-icon" aria-hidden="true">
                      <DisciplineBadgeIcon slug={d.slug} />
                    </div>
                    <h3 className="card-name">{d.name}</h3>
                    {hasTargetedUpcoming && <UpcomingEventBadge />}
                    <p className="card-tagline">
                      {d.taglineLines.map((line, i) => (
                        <Fragment key={line}>
                          {line}
                          {i < d.taglineLines.length - 1 && <br />}
                        </Fragment>
                      ))}
                    </p>
                    <div className="card-arrow-action" aria-hidden="true">
                      <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M3 8h10m0 0L8.5 3.5M13 8l-4.5 4.5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="disciplines-campus-banner reveal-item">
            <div className="campus-banner-line" />
            <span className="campus-banner-text">SAME CAMPUS &nbsp;·&nbsp; BRIGHTER TOMORROWS</span>
            <div className="campus-banner-line" />
          </div>
        </div>
      </section>

      {/* Section 2: Advanced Learning Opportunities */}
      <section className="section workshops-section" id="workshops">
        <div id="workshops-main-content" className="workshops-transition-wrapper">
          <div className="container grid-2-columns">
            <div className="sticky-column-left">
              <span className="section-tag reveal-item">CHAPTER · 02</span>
              <h2 className="section-title reveal-item">
                Advanced
                <br />
                learning
                <br />
                <span className="italic-serif">opportunities.</span>
              </h2>
              <p className="section-desc reveal-item">
                Specialized training programs bridging traditional craftsmanship with modern technology and creative
                entrepreneurship.
              </p>
              <ChapterUpcomingCallout events={upcomingByChapter['chapter-02']} compact />
            </div>

            <div className="workshops-grid">
              {displayedWorkshops.map((w) => {
                const hasTargetedUpcoming = upcomingByChapter['chapter-02'].some(
                  (ev) => ev.parent_slug && ev.parent_slug.toLowerCase() === (w.slug || '').toLowerCase()
                );
                return (
                  <Link
                    key={w.slug || w.id}
                    to={`/workshop/${w.slug || w.id}`}
                    className="workshop-card reveal-item"
                    data-workshop-id={w.num}
                  >
                    <div className="card-header">
                      <span className="workshop-tag">{w.cardTag}</span>
                      <span className="workshop-num">{w.id}</span>
                    </div>
                    <h3 className="workshop-title">{w.title}</h3>
                    {hasTargetedUpcoming && <UpcomingEventBadge />}
                    <div className="card-footer">
                      <span className="workshop-schedule">{w.cardSchedule}</span>
                      <div className="arrow-btn" aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path
                            d="M1 8H15M15 8L8 1M15 8L8 15"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div
            className="chapter-summary-banner reveal-item"
            style={{
              maxWidth: '1280px',
              margin: '3rem auto 0 auto',
              padding: '1.75rem 2rem',
              background:
                'linear-gradient(135deg, rgba(15, 29, 92, 0.04) 0%, rgba(200, 90, 50, 0.06) 100%)',
              borderRadius: '12px',
              borderLeft: '4px solid var(--color-text-primary)',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.25rem',
                fontStyle: 'italic',
                color: 'var(--color-text-primary)',
                margin: 0,
                fontWeight: 500,
              }}
            >
              “Every discipline combines technical skill, cultural knowledge, creativity, wellbeing, and collaborative
              learning.”
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Flagship Workshops & Events */}
      <section className="section flagship-section" id="flagship">
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">CHAPTER · 03</span>
            <h2 className="section-title reveal-item">
              Flagship
              <br />
              workshops &amp;
              <br />
              <span className="italic-serif">events.</span>
            </h2>
            <p className="section-desc reveal-item">
              Immersive arts camps, educational empowerment programs, and public exhibitions celebrating living heritage and
              unseen viewpoints.
            </p>
            <ChapterUpcomingCallout events={upcomingByChapter['chapter-03']} compact />
          </div>

          <div className="flagship-grid">
            {displayedFlagshipEvents.map((ev) => {
              const hasTargetedUpcoming = upcomingByChapter['chapter-03'].some(
                (uev) => uev.parent_slug && uev.parent_slug.toLowerCase() === (ev.slug || '').toLowerCase()
              );
              return (
                <Link
                  key={ev.slug || ev.id}
                  to={`/event/${ev.id}`}
                  className="flagship-card reveal-item"
                  data-event-id={ev.num}
                >
                  <img
                    src={ev.cardImage}
                    alt={ev.title}
                    className="flagship-card-bg"
                    style={{ objectPosition: ev.cardObjectPosition }}
                  />
                  <div className="flagship-card-content">
                    <span className={`flagship-tag flagship-tag--${ev.tagVariant}`}>
                      <FlagshipTagIcon variant={ev.tagVariant} />
                      {ev.tag}
                    </span>
                    {hasTargetedUpcoming && <UpcomingEventBadge />}
                    <h3 className="flagship-title">{ev.title}</h3>
                    <p className="flagship-card-desc">{ev.cardDesc}</p>
                  </div>
                  <div className="arrow-btn" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path
                        d="M2 8H14M14 8L8.5 2.5M14 8L8.5 13.5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Learning Pathways */}
      <section className="section pathways-section" id="pathways">
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">CHAPTER · 04</span>
            <h2 className="section-title reveal-item">
              Our learning
              <br />
              <span className="italic-serif">pathways.</span>
            </h2>
            <p className="section-desc reveal-item">
              Tailored learning tracks designed for different life stages — fostering curiosity in children, leadership in
              youth, and professional growth in adults.
            </p>
            <ChapterUpcomingCallout events={upcomingByChapter['chapter-04']} compact />
          </div>

          <div className="pathways-grid">
            {displayedPathways.map((p) => {
              const pathwaySlug = p.slug || `pathway-${p.title.toLowerCase()}`;
              const pathwayUpcoming = upcomingChapterEvents.filter(
                (ev) =>
                  ev.chapter === 'chapter-04' &&
                  (!ev.parent_slug || ev.parent_slug.toLowerCase() === pathwaySlug)
              );
              return (
                <div key={p.title} className="pathway-card reveal-item">
                  <div className="pathway-header">
                    <h3 className="pathway-title">{p.title}</h3>
                    <span className="pathway-age">{p.age}</span>
                  </div>
                  <div className="pathway-line" />
                  <p className="pathway-desc">{p.desc}</p>
                  {p.goals && <p className="pathway-goals">{p.goals}</p>}
                  {pathwayUpcoming.length > 0 && (
                    <div
                      style={{
                        marginTop: '1rem',
                        paddingTop: '0.85rem',
                        borderTop: '1px dashed rgba(15, 29, 92, 0.16)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          color: 'var(--color-pink)',
                          marginBottom: '0.45rem',
                        }}
                      >
                        Upcoming Events
                      </div>
                      {pathwayUpcoming.map((ev) => (
                        <div
                          key={ev.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.5rem',
                            marginTop: '0.35rem',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.88rem',
                              fontWeight: 500,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              flexWrap: 'wrap',
                            }}
                          >
                            <UpcomingEventBadge />
                            <span>
                              {ev.title}
                              {ev.event_date ? ` · ${ev.event_date}` : ''}
                            </span>
                          </span>
                          <Link
                            to={`/enroll?event=${ev.id}`}
                            style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-teal)' }}
                          >
                            Register &rarr;
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
