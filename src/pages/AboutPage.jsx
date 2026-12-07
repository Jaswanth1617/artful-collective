import { Link } from 'react-router-dom';
import {
  aboutStats,
  capabilities,
  differentiators,
  founders,
  partnerTypes,
  visionItems,
} from '../data/about';
import StatCounter from '../components/StatCounter';
import { useRevealObserver } from '../hooks/useRevealObserver';

export default function AboutPage() {
  useRevealObserver('about');

  return (
    <>
      {/* Hero Section */}
      <section className="section about-hero-section" style={{ paddingTop: '12rem' }}>
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">WHO WE ARE</span>
            <h1 className="section-title reveal-item">
              அ (A)
              <br />
              Artful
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
              Art. Education. Wellbeing. Social Change. Where creativity becomes a way of learning, living, and
              transforming communities.
            </p>
          </div>

          <div className="about-hero-content reveal-item">
            <p className="about-lead">
              அ (A) Artful Collective was born from a simple belief: Art is not an extracurricular activity, rather a way
              of understanding ourselves, each other, and the world around us.
            </p>
            <p className="about-body">
              After spending over a decade designing and implementing arts-based education programmes across government
              schools in Tamil Nadu, we witnessed something remarkable. Students who struggled to speak found confidence
              through theatre. Young people discovered leadership through martial arts. Communities rediscovered their
              heritage through folk arts. Teachers transformed classrooms using storytelling, music, and movement.
            </p>
            <p className="about-body">
              Having successfully reached over 150,000 students and 50,000 adults through public education systems and
              community engagement, we are now bringing these proven methodologies to schools, colleges, organisations,
              families, and communities everywhere.
            </p>
            <p className="about-body">
              At Artful Collective, traditional knowledge meets contemporary education to create meaningful learning
              experiences that nurture creativity, wellbeing, leadership, and social responsibility.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Why We Exist & Our Vision */}
      <section className="section why-exist-section" style={{ backgroundColor: 'var(--color-card-bg)' }}>
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">WHY WE EXIST</span>
            <h2 className="section-title reveal-item">
              Empathy &amp;
              <br />
              <span className="italic-serif">resilience.</span>
            </h2>
            <p className="section-desc reveal-item">
              The future demands more than academic excellence. It demands active human capabilities taught through
              patient experience.
            </p>
          </div>

          <div className="exist-vision-grid">
            <div className="exist-card reveal-item">
              <h3 className="exist-title">Capabilities for the Future</h3>
              <p className="exist-desc">
                Art teaches vital life capabilities, not through textbooks, but through deliberate experience:
              </p>
              <div className="capabilities-pills">
                {capabilities.map((cap) => (
                  <span key={cap} className="cap-pill">
                    {cap}
                  </span>
                ))}
              </div>
              <p className="exist-desc" style={{ marginTop: '1.5rem' }}>
                Our mission is to make arts-based education accessible to every learner, regardless of age, background,
                or socio-economic status.
              </p>
            </div>

            <div
              className="vision-card reveal-item"
              style={{ borderTop: '1px solid rgba(15, 29, 92, 0.08)', paddingTop: '2rem' }}
            >
              <h3 className="exist-title">Our Vision</h3>
              <p className="exist-desc">We envision a future where:</p>
              <ul className="vision-list">
                {visionItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: What Makes Us Different */}
      <section className="section diff-section">
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">WHAT MAKES US DIFFERENT</span>
            <h2 className="section-title reveal-item">
              A methodology
              <br />
              <span className="italic-serif">proven at scale.</span>
            </h2>
            <p className="section-desc reveal-item">
              Bridging traditional artistry with modern curriculum design, scale, and emotional wellness.
            </p>
          </div>

          <div className="diff-grid">
            {differentiators.map((item) => (
              <div key={item.title} className="diff-card reveal-item">
                <h3 className="diff-card-title">{item.title}</h3>
                <p className="diff-card-desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Our Impact */}
      <section className="section impact-section" style={{ backgroundColor: 'var(--color-card-bg)' }}>
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">OUR IMPACT</span>
            <h2 className="section-title reveal-item">
              Numbers that
              <br />
              <span className="italic-serif">tell our story.</span>
            </h2>
            <p className="section-desc reveal-item">
              Over a decade of commitment to public education systems, schools, and cultural communities.
            </p>
          </div>

          <div className="about-stats-grid reveal-item">
            {aboutStats.map((stat) => (
              <div key={stat.label} className="about-stat-card has-bg-img">
                <img src={stat.image} alt={stat.alt} className="stat-card-bg" />
                <StatCounter target={stat.target} suffix={stat.suffix} />
                <span className="stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Who We Work With */}
      <section className="section partners-section">
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">WHO WE WORK WITH</span>
            <h2 className="section-title reveal-item">
              Customised
              <br />
              <span className="italic-serif">programmes.</span>
            </h2>
            <p className="section-desc reveal-item">
              We tailor our methodologies according to the needs of the organisation and participants.
            </p>
          </div>

          <div className="partners-grid reveal-item">
            {partnerTypes.map((partner) => (
              <div key={partner} className="partner-item">
                {partner}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Our Founders */}
      <section className="section founders-section" style={{ backgroundColor: 'var(--color-card-bg)' }}>
        <div className="container grid-2-columns">
          <div className="sticky-column-left">
            <span className="section-tag reveal-item">OUR FOUNDERS</span>
            <h2 className="section-title reveal-item">
              The minds
              <br />
              behind the
              <br />
              <span className="italic-serif">collective.</span>
            </h2>
            <p className="section-desc reveal-item">
              Bringing together social development leadership, cultural practices, psychology, and performance science.
            </p>
          </div>

          <div className="founders-grid">
            {founders.map((founder) => (
              <div key={founder.name} className="founder-card reveal-item">
                <h3 className="founder-name">{founder.name}</h3>
                <span className="founder-role">{founder.role}</span>
                <div className="founder-line" />
                <p className="founder-bio">{founder.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: CTA */}
      <section className="section cta-section about-cta-section">
        <div className="container about-cta-inner">
          <span className="section-tag reveal-item" style={{ paddingLeft: 0, marginBottom: 0 }}>
            <span style={{ borderBottom: '1px solid var(--color-text-primary)', paddingBottom: '5px' }}>
              COLLABORATE
            </span>
          </span>
          <h2 className="section-title reveal-item about-cta-title">
            Let&apos;s build
            <br />
            something <span className="italic-serif">together.</span>
          </h2>
          <p className="reveal-item about-cta-desc">
            Whether you are a school, organisation, government institution, CSR partner or community group, we believe art
            has the power to transform how people learn, connect and thrive. At every age, art remains a pathway—to self,
            to community, and to the future.
          </p>
          <div className="reveal-item about-cta-actions">
            <Link to="/enroll" className="btn btn-primary">
              ENROLL NOW &rarr;
            </Link>
            <a href="mailto:hello@artfulcollective.in" className="btn btn-text">
              GET IN TOUCH
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
