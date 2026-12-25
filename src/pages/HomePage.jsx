import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { heroArches, homeDisciplines } from '../data/disciplines';
import { workshops } from '../data/workshops';
import { flagshipEvents } from '../data/events';
import { heroStats, impactMarqueeStats, pathways } from '../data/impact';
import { scrollToSectionId } from '../components/Header';
import StatCounter from '../components/StatCounter';
import { DisciplineBadgeIcon, FlagshipTagIcon, ImpactIcon } from '../components/Icons';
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
  const [publishedEvents, setPublishedEvents] = useState([]);

  useEffect(() => {
    let active = true;
    fetch('/api/public/events')
      .then((res) => (res.ok ? res.json() : { events: [] }))
      .then((data) => {
        if (active) setPublishedEvents(data.events || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useRevealObserver(`home-${publishedEvents.length}`);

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
          </div>

          <div className="disciplines-grid">
            {homeDisciplines.map((d) => (
              <Link
                key={d.id}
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
            ))}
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
            </div>

            <div className="workshops-grid">
              {workshops.map((w) => (
                <Link
                  key={w.id}
                  to={`/workshop/${w.id}`}
                  className="workshop-card reveal-item"
                  data-workshop-id={w.num}
                >
                  <div className="card-header">
                    <span className="workshop-tag">{w.cardTag}</span>
                    <span className="workshop-num">{w.id}</span>
                  </div>
                  <h3 className="workshop-title">{w.title}</h3>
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
              ))}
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
          </div>

          <div className="flagship-grid">
            {flagshipEvents.map((ev) => (
              <Link
                key={ev.id}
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
            ))}
          </div>
        </div>
      </section>

      {/* Published Upcoming Events from Admin Portal */}
      {publishedEvents.length > 0 && (
        <section className="section published-events-section" id="upcoming-events">
          <div className="container grid-2-columns">
            <div className="sticky-column-left">
              <span className="section-tag reveal-item">UPCOMING EVENTS</span>
              <h2 className="section-title reveal-item">
                Live cohorts &amp;
                <br />
                <span className="italic-serif">schedules.</span>
              </h2>
              <p className="section-desc reveal-item">
                Open programmes, performances, and workshops currently published for registration.
              </p>
            </div>

            <div className="published-events-grid">
              {publishedEvents.map((ev) => (
                <article key={ev.id} className="published-event-card reveal-item revealed">
                  {ev.cover_image_url && (
                    <div className="published-event-media">
                      <img src={ev.cover_image_url} alt={ev.title} loading="lazy" />
                    </div>
                  )}
                  <div className="published-event-body">
                    <div className="published-event-meta-top">
                      <span>{ev.category}</span>
                      {ev.event_date && <span>{ev.event_date}</span>}
                    </div>
                    <h3 className="published-event-title">{ev.title}</h3>
                    <div className="published-event-details">
                      {[
                        [ev.start_time, ev.end_time].filter(Boolean).join(' – '),
                        ev.venue,
                        ev.max_capacity != null
                          ? `${Math.max(0, ev.max_capacity - (ev.registered_count || 0))} seats left`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                    {ev.description && <p className="published-event-desc">{ev.description}</p>}
                    <div style={{ marginTop: '0.5rem' }}>
                      <Link to={`/enroll?event=${ev.id}`} className="btn btn-primary">
                        REGISTER &rarr;
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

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
          </div>

          <div className="pathways-grid">
            {pathways.map((p) => (
              <div key={p.title} className="pathway-card reveal-item">
                <div className="pathway-header">
                  <h3 className="pathway-title">{p.title}</h3>
                  <span className="pathway-age">{p.age}</span>
                </div>
                <div className="pathway-line" />
                <p className="pathway-desc">{p.desc}</p>
                {p.goals && <p className="pathway-goals">{p.goals}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
