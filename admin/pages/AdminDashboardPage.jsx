import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminRequest } from '../services/adminApi';

function RegistrationTrendChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="adm-empty-box">
        No registration activity recorded in the last 30 days.
      </div>
    );
  }

  const width = 560;
  const height = 200;
  const pad = { top: 18, right: 18, bottom: 32, left: 32 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  const points = data.map((d, i) => {
    const x = data.length === 1 ? pad.left + innerW / 2 : pad.left + (i / (data.length - 1)) * innerW;
    const y = pad.top + innerH - (d.count / maxCount) * innerH;
    return { ...d, x, y };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${pad.top + innerH} L ${points[0].x} ${pad.top + innerH} Z`;

  return (
    <div className="adm-chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="adm-chart-svg" role="img" aria-label="Registration trend chart">
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + innerH} stroke="rgba(29,27,75,0.16)" />
        <line
          x1={pad.left}
          y1={pad.top + innerH}
          x2={width - pad.right}
          y2={pad.top + innerH}
          stroke="rgba(29,27,75,0.16)"
        />
        {points.length > 1 && <path d={areaPath} fill="rgba(232, 93, 117, 0.14)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#E85D75" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {points.map((p) => (
          <g key={p.date}>
            <circle cx={p.x} cy={p.y} r="4" fill="#1D1B4B" />
            <title>{`${p.date}: ${p.count} registration(s)`}</title>
          </g>
        ))}
        <text x={pad.left - 8} y={pad.top + 4} textAnchor="end" fontSize="10" fill="#475569">
          {maxCount}
        </text>
        <text x={pad.left - 8} y={pad.top + innerH} textAnchor="end" fontSize="10" fill="#475569">
          0
        </text>
        <text x={pad.left} y={height - 8} fontSize="10" fill="#475569">
          {points[0].date}
        </text>
        {points.length > 1 && (
          <text x={width - pad.right} y={height - 8} textAnchor="end" fontSize="10" fill="#475569">
            {points[points.length - 1].date}
          </text>
        )}
      </svg>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { adminPath } = useAdminAuth();
  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Dashboard Overview — ARTful Admin';
    let mounted = true;

    Promise.all([
      adminRequest('/api/admin/dashboard/stats'),
      adminRequest('/api/admin/dashboard/analytics'),
    ])
      .then(([statsData, analyticsData]) => {
        if (!mounted) return;
        setOverview(statsData);
        setAnalytics(analyticsData);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Failed to load dashboard data.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="adm-panel">
        <p className="adm-muted">Loading live database metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="adm-alert is-error" role="alert">
        {error}
      </div>
    );
  }

  const stats = overview?.stats || {};
  const statCards = [
    { label: 'Total Registered Participants', value: stats.total_participants ?? 0, tone: 'indigo' },
    { label: 'Total Events', value: stats.total_events ?? 0, tone: 'pink' },
    { label: 'Upcoming Events', value: stats.upcoming_events ?? 0, tone: 'teal' },
    { label: 'Completed Events', value: stats.completed_events ?? 0, tone: 'slate' },
    { label: 'Total Enquiries', value: stats.total_enquiries ?? 0, tone: 'amber' },
    { label: 'Published Events', value: stats.published_events ?? 0, tone: 'cyan' },
  ];

  const eventStats = analytics?.event_statistics || [];
  const maxEventCount = Math.max(1, ...eventStats.map((e) => e.participants));

  return (
    <div className="adm-stack">
      {/* Stat Cards */}
      <div className="adm-stats-grid">
        {statCards.map((card) => (
          <div key={card.label} className={`adm-stat-card tone-${card.tone}`}>
            <span className="adm-stat-label">{card.label}</span>
            <strong className="adm-stat-value">{card.value}</strong>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="adm-two-col">
        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2>Registration Analytics (Last 30 Days)</h2>
          </div>
          <RegistrationTrendChart data={analytics?.registration_trend || []} />
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2>Event-wise Participant Statistics</h2>
          </div>
          {eventStats.length === 0 ? (
            <div className="adm-empty-box">No registrations recorded yet.</div>
          ) : (
            <div className="adm-bars">
              {eventStats.map((row) => (
                <div key={row.label} className="adm-bar-row">
                  <div className="adm-bar-label">
                    <span>{row.label}</span>
                    <strong>{row.participants}</strong>
                  </div>
                  <div className="adm-bar-track">
                    <div
                      className="adm-bar-fill"
                      style={{ width: `${Math.max(6, (row.participants / maxEventCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Lists Row */}
      <div className="adm-two-col">
        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2>Recent Registrations</h2>
            <Link to={adminPath('participants')} className="adm-text-link">
              View All &rarr;
            </Link>
          </div>
          {(overview?.recent_registrations || []).length === 0 ? (
            <div className="adm-empty-box">No participant registrations yet.</div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Participant</th>
                    <th>Program / Event</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recent_registrations.map((reg) => (
                    <tr key={reg.id}>
                      <td>
                        <Link to={adminPath(`participants/${reg.id}`)} className="adm-text-link">
                          {reg.registration_code}
                        </Link>
                      </td>
                      <td>
                        <div>{reg.fullname}</div>
                        <small className="adm-muted">{reg.email}</small>
                      </td>
                      <td>{reg.event_title || reg.program}</td>
                      <td>
                        <span className="adm-badge">{reg.registration_status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2>Recent Enquiries</h2>
            <Link to={adminPath('enquiries')} className="adm-text-link">
              View All &rarr;
            </Link>
          </div>
          {(overview?.recent_enquiries || []).length === 0 ? (
            <div className="adm-empty-box">No enquiries submitted yet.</div>
          ) : (
            <div className="adm-mini-list">
              {overview.recent_enquiries.map((enq) => (
                <div key={enq.id} className="adm-mini-item">
                  <div>
                    <strong>{enq.fullname}</strong>
                    <div className="adm-muted">{enq.subject}</div>
                  </div>
                  <span className={`adm-badge status-${enq.status.toLowerCase().replace(/\s+/g, '-')}`}>
                    {enq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Upcoming Events List */}
      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Upcoming Events</h2>
          <Link to={adminPath('events')} className="adm-text-link">
            Manage Events &rarr;
          </Link>
        </div>
        {(overview?.upcoming_events || []).length === 0 ? (
          <div className="adm-empty-box">No upcoming events created yet.</div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Venue</th>
                  <th>Capacity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {overview.upcoming_events.map((ev) => (
                  <tr key={ev.id}>
                    <td>{ev.title}</td>
                    <td>{ev.category}</td>
                    <td>{ev.event_date || 'TBD'}</td>
                    <td>{ev.venue || 'TBD'}</td>
                    <td>
                      {ev.registered_count}
                      {ev.max_capacity != null ? ` / ${ev.max_capacity}` : ''}
                    </td>
                    <td>
                      <span className={`adm-badge status-${ev.status.toLowerCase()}`}>{ev.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
