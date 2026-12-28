import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../utils/api';

export function UpcomingEventBadge({ label = 'Upcoming Event' }) {
  return <span className="upcoming-event-badge">{label}</span>;
}

export default function ChapterUpcomingCallout({ events = [], compact = false }) {
  if (!events || events.length === 0) return null;

  return (
    <div className={`chapter-upcoming-callout${compact ? ' is-compact' : ''}`}>
      <div className="chapter-upcoming-header">
        <UpcomingEventBadge />
        <span className="chapter-upcoming-count">
          {events.length} {events.length === 1 ? 'Scheduled Event' : 'Scheduled Events'}
        </span>
      </div>

      <div className="chapter-upcoming-list">
        {events.map((ev) => {
          const metaParts = [
            ev.event_date,
            [ev.start_time, ev.end_time].filter(Boolean).join(' – '),
            ev.venue,
            ev.max_capacity != null
              ? `${Math.max(0, ev.max_capacity - (ev.registered_count || 0))} seats left`
              : null,
          ].filter(Boolean);

          return (
            <div key={ev.id} className="chapter-upcoming-row">
              {ev.cover_image_url && (
                <img
                  src={resolveMediaUrl(ev.cover_image_url)}
                  alt={ev.title}
                  className="chapter-upcoming-thumb"
                />
              )}
              <div className="chapter-upcoming-info">
                <div className="chapter-upcoming-title-line">
                  <strong>{ev.title}</strong>
                  <UpcomingEventBadge />
                </div>
                {metaParts.length > 0 && (
                  <div className="chapter-upcoming-meta">{metaParts.join(' · ')}</div>
                )}
                {(ev.short_summary || ev.description) && (
                  <p className="chapter-upcoming-desc">
                    {ev.short_summary || ev.description}
                  </p>
                )}
              </div>
              <Link to={`/enroll?event=${ev.id}`} className="btn btn-primary chapter-upcoming-cta">
                Register &rarr;
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
