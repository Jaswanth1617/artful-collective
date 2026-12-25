from flask import Blueprint, jsonify
from backend.auth import require_admin
from backend.db import fetch_all, fetch_one

dashboard_bp = Blueprint("admin_dashboard", __name__, url_prefix="/api/admin/dashboard")


@dashboard_bp.get("/stats")
@require_admin
def get_dashboard_stats():
    counts = fetch_one(
        """
        SELECT
            (SELECT COUNT(*)::int FROM public.registrations) AS total_participants,
            (SELECT COUNT(*)::int FROM public.events) AS total_events,
            (
                SELECT COUNT(*)::int FROM public.events
                WHERE event_type = 'upcoming'
                  AND status IN ('Draft', 'Published')
                  AND (event_date IS NULL OR event_date >= CURRENT_DATE)
            ) AS upcoming_events,
            (
                SELECT COUNT(*)::int FROM public.events
                WHERE (event_date IS NOT NULL AND event_date < CURRENT_DATE) OR status = 'Archived'
            ) AS completed_events,
            (SELECT COUNT(*)::int FROM public.events WHERE status = 'Published') AS published_events,
            (SELECT COUNT(*)::int FROM public.enquiries) AS total_enquiries,
            (SELECT COUNT(*)::int FROM public.enquiries WHERE status = 'New') AS new_enquiries
        """
    )

    # Strictly non-sensitive summary fields for recent registrations
    recent_registrations = fetch_all(
        """
        SELECT
            r.id, r.registration_code, r.fullname, r.email, r.mobile, r.city,
            r.program, r.registration_status, r.payment_status, r.created_at,
            e.title AS event_title
        FROM public.registrations r
        LEFT JOIN public.events e ON e.id = r.event_id
        ORDER BY r.created_at DESC
        LIMIT 6
        """
    )

    recent_enquiries = fetch_all(
        """
        SELECT id, enquiry_code, fullname, email, subject, status, created_at
        FROM public.enquiries
        ORDER BY created_at DESC
        LIMIT 6
        """
    )

    upcoming_event_list = fetch_all(
        """
        SELECT
            e.id, e.title, e.category, e.chapter, e.event_date, e.start_time, e.venue,
            e.status, e.max_capacity,
            (
                SELECT COUNT(*)::int FROM public.registrations r
                WHERE r.event_id = e.id AND r.registration_status != 'Cancelled'
            ) AS registered_count
        FROM public.events e
        WHERE e.event_type = 'upcoming'
          AND e.status IN ('Draft', 'Published')
          AND (e.event_date IS NULL OR e.event_date >= CURRENT_DATE)
        ORDER BY e.event_date ASC NULLS LAST, e.created_at DESC
        LIMIT 6
        """
    )

    return jsonify(
        {
            "stats": counts,
            "recent_registrations": [
                {
                    **row,
                    "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                }
                for row in recent_registrations
            ],
            "recent_enquiries": [
                {
                    **row,
                    "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                }
                for row in recent_enquiries
            ],
            "upcoming_events": [
                {
                    **row,
                    "id": str(row["id"]),
                    "event_date": row["event_date"].isoformat() if row["event_date"] else None,
                }
                for row in upcoming_event_list
            ],
        }
    )


@dashboard_bp.get("/analytics")
@require_admin
def get_dashboard_analytics():
    daily_trend = fetch_all(
        """
        SELECT TO_CHAR(created_at::date, 'YYYY-MM-DD') AS date, COUNT(*)::int AS count
        FROM public.registrations
        WHERE created_at >= NOW() - INTERVAL '30 days'
        GROUP BY created_at::date
        ORDER BY created_at::date ASC
        """
    )

    event_breakdown = fetch_all(
        """
        SELECT
            COALESCE(e.title, r.program) AS label,
            COUNT(*)::int AS participants
        FROM public.registrations r
        LEFT JOIN public.events e ON e.id = r.event_id
        GROUP BY COALESCE(e.title, r.program)
        ORDER BY participants DESC
        LIMIT 10
        """
    )

    enquiry_status_breakdown = fetch_all(
        """
        SELECT status, COUNT(*)::int AS count
        FROM public.enquiries
        GROUP BY status
        ORDER BY count DESC
        """
    )

    return jsonify(
        {
            "registration_trend": daily_trend,
            "event_statistics": event_breakdown,
            "enquiry_breakdown": enquiry_status_breakdown,
        }
    )
