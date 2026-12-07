import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamFilterTabs, teamMembers, teamTiers } from '../data/team';
import StatCounter from '../components/StatCounter';
import { useRevealObserver } from '../hooks/useRevealObserver';

export default function TeamPage() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState(null);

  useRevealObserver(`team-${activeFilter}-${searchQuery}`);

  useEffect(() => {
    document.body.style.overflow = selectedMember ? 'hidden' : '';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    if (selectedMember) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedMember]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teamMembers.filter((m) => {
      const matchesFilter = activeFilter === 'all' || m.category === activeFilter || m.group === activeFilter;
      const matchesQuery =
        !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q) || m.dept.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [activeFilter, searchQuery]);

  return (
    <>
      {/* Hero Section */}
      <section className="section team-hero-section">
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">OUR PEOPLE</span>
            <h1 className="section-title reveal-item">
              Meet the
              <br />
              <span className="italic-serif">Collective.</span>
            </h1>
            <p
              className="section-desc reveal-item"
              style={{
                fontSize: '1.25rem',
                fontFamily: 'var(--font-serif)',
                fontStyle: 'italic',
                color: 'var(--color-text-primary)',
                lineHeight: 1.6,
              }}
            >
              Dedicated social workers, cultural council members, studio managers, and creative leaders uniting art,
              education, and community transformation.
            </p>
          </div>

          <div className="about-hero-content reveal-item">
            <p className="about-lead">
              Behind Artful Collective is a passionate group of leaders committed to empowering communities, preserving
              rich traditional heritage, and inspiring positive social change across Tamil Nadu.
            </p>
            <p className="about-body">
              Our team combines decades of field experience in professional social work, traditional performing arts,
              martial arts excellence, political consulting, and strategic content development. Together, we work
              hand-in-hand with schools, artists, and communities to foster inclusion, shared ownership, and creative
              leadership.
            </p>

            <div className="stats-grid team-stats-grid reveal-item">
              <div className="stat-card">
                <StatCounter target={11} immediate />
                <span className="stat-label">CORE LEADERS</span>
              </div>
              <div className="stat-card">
                <StatCounter target={20} suffix="+" immediate />
                <span className="stat-label">YEARS HERITAGE</span>
              </div>
              <div className="stat-card">
                <StatCounter target={150} suffix="k+" immediate />
                <span className="stat-label">LIVES IMPACTED</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Members Main Section */}
      <section className="section team-main-section" style={{ paddingTop: '1rem', backgroundColor: 'rgba(255, 255, 255, 0.4)' }}>
        <div className="container">
          <div className="team-controls-bar reveal-item">
            <div className="team-filter-tabs" id="team-filter-tabs">
              {teamFilterTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`team-tab-btn${activeFilter === tab.key ? ' active' : ''}`}
                  onClick={() => setActiveFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="team-search-box">
              <svg
                className="team-search-icon"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                type="text"
                id="team-search-input"
                className="team-search-input"
                placeholder="Search team by name or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {filteredMembers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--color-text-muted)' }}>
              No team members match your current filter or search.
            </div>
          ) : (
            teamTiers.map((tierMeta) => {
              const membersInTier = filteredMembers.filter((m) => m.tier === tierMeta.tier);
              if (membersInTier.length === 0) return null;

              return (
                <div key={tierMeta.id} className="team-tier-section" id={tierMeta.id}>
                  <div className="team-tier-header reveal-item">
                    <div className="team-tier-title-wrap">
                      <span className="team-tier-number">{tierMeta.number}</span>
                      <div>
                        <span className="team-tier-badge">{tierMeta.badge}</span>
                        <h2 className="team-tier-title">{tierMeta.title}</h2>
                      </div>
                    </div>
                    <p className="team-tier-desc">{tierMeta.desc}</p>
                  </div>

                  <div className="team-grid">
                    {membersInTier.map((member) => (
                      <div key={member.id} className="team-card reveal-item revealed">
                        <div
                          className="team-card-image-wrap"
                          onClick={() => setSelectedMember(member)}
                          title="Click to view profile"
                        >
                          {member.isMonogram ? (
                            <div className="team-founder-avatar-wrap">
                              <img src={member.img} alt={`${member.name} Emblem`} className="team-founder-emblem" />
                              <span className="team-founder-monogram">{member.monogram}</span>
                            </div>
                          ) : (
                            <img src={member.img} alt={member.name} className="team-card-img" loading="lazy" />
                          )}
                          <span className="team-dept-badge">{member.dept}</span>
                        </div>

                        <div className="team-card-body">
                          <h3 className="team-card-name">{member.name}</h3>
                          <span className="team-card-role">{member.role}</span>
                          <p className="team-card-bio">{member.bio}</p>
                          <div className="team-card-footer">
                            <button
                              type="button"
                              className="team-view-bio-btn"
                              onClick={() => setSelectedMember(member)}
                            >
                              <span>READ FULL PROFILE</span>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* CTA Banner Section */}
      <section className="section team-cta-section" style={{ backgroundColor: 'var(--color-card-bg)', padding: '5rem 0' }}>
        <div className="container text-center" style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <span className="section-tag reveal-item">WORK WITH US</span>
          <h2 className="section-title reveal-item">
            Collaborate with <span className="italic-serif">our leaders.</span>
          </h2>
          <p className="section-desc reveal-item" style={{ margin: '1.5rem auto 2.5rem', maxWidth: '600px' }}>
            Whether you represent an educational institution, government body, NGO, or creative organization, our team is
            ready to design and deliver meaningful arts and social impact programs.
          </p>
          <div
            className="hero-actions reveal-item"
            style={{ justifyContent: 'center', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}
          >
            <Link to="/contact" className="btn btn-primary">
              GET IN TOUCH &rarr;
            </Link>
            <Link to="/enroll" className="btn btn-secondary">
              EXPLORE PROGRAMS
            </Link>
          </div>
        </div>
      </section>

      {/* Team Member Detail Modal */}
      <div
        className={`team-modal-backdrop${selectedMember ? ' active' : ''}`}
        id="team-modal-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelectedMember(null);
        }}
      >
        {selectedMember && (
          <div className="team-modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-name">
            <button
              type="button"
              className="team-modal-close"
              onClick={() => setSelectedMember(null)}
              aria-label="Close modal"
            >
              &times;
            </button>
            <div className="team-modal-grid">
              <div>
                <div className="team-modal-img-wrap">
                  <img
                    id="modal-img"
                    src={selectedMember.img}
                    alt={selectedMember.name}
                    data-name={selectedMember.name.toLowerCase()}
                    className="team-modal-img"
                  />
                </div>
                <div style={{ marginTop: '1.25rem' }}>
                  <span id="modal-dept" className="team-dept-badge" style={{ position: 'static', display: 'inline-block' }}>
                    {selectedMember.modalDept}
                  </span>
                </div>
              </div>
              <div>
                <h2 id="modal-name" className="team-modal-name">
                  {selectedMember.name}
                </h2>
                <div id="modal-role" className="team-modal-role">
                  {selectedMember.role}
                </div>
                <div style={{ width: '50px', height: '2px', background: 'var(--color-pink)', margin: '1rem 0' }} />
                <p id="modal-bio" className="team-modal-full-bio">
                  {selectedMember.bio}
                </p>
                <div
                  style={{
                    marginTop: '2rem',
                    paddingTop: '1.5rem',
                    borderTop: '1px solid rgba(29, 27, 75, 0.1)',
                    display: 'flex',
                    gap: '1rem',
                    alignItems: 'center',
                  }}
                >
                  <Link
                    to="/contact"
                    className="btn btn-primary"
                    style={{ padding: '0.6rem 1.4rem', fontSize: '0.8rem' }}
                    onClick={() => setSelectedMember(null)}
                  >
                    CONTACT VIA ARTFUL COLLECTIVE &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
