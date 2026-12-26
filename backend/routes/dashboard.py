from flask import Blueprint, jsonify
from backend.auth import require_admin
from backend.db import fetch_one

dashboard_bp = Blueprint("admin_dashboard", __name__, url_prefix="/api/admin/dashboard")


@dashboard_bp.get("/stats")
@require_admin
def get_dashboard_stats():
    row = fetch_one(
        """
        SELECT json_build_object(
            'stats', json_build_object(
                'total_participants', (SELECT COUNT(*)::int FROM public.registrations),
                'total_events', (SELECT COUNT(*)::int FROM public.events),
                'upcoming_events', (
                    SELECT COUNT(*)::int FROM public.events
                    WHERE event_type = 'upcoming'
                      AND status IN ('Draft', 'Published')
                      AND (event_date IS NULL OR event_date >= CURRENT_DATE)
                ),
                'completed_events', (
                    SELECT COUNT(*)::int FROM public.events
                    WHERE (event_date IS NOT NULL AND event_date < CURRENT_DATE) OR status = 'Archived'
                ),
                'published_events', (SELECT COUNT(*)::int FROM public.events WHERE status = 'Published'),
                'total_enquiries', (SELECT COUNT(*)::int FROM public.enquiries),
                'new_enquiries', (SELECT COUNT(*)::int FROM public.enquiries WHERE status = 'New')
            ),
            'recent_registrations', COALESCE((
                SELECT json_agg(t) FROM (
                    SELECT
                        r.id, r.registration_code, r.fullname, r.email, r.mobile, r.city,
                        r.program, r.registration_status, r.payment_status, r.created_at,
                        e.title AS event_title
                    FROM public.registrations r
                    LEFT JOIN public.events e ON e.id = r.event_id
                    ORDER BY r.created_at DESC
                    LIMIT 6
                ) t
            ), '[]'::json),
            'recent_enquiries', COALESCE((
                SELECT json_agg(t) FROM (
                    SELECT id, enquiry_code, fullname, email, subject, status, created_at
                    FROM public.enquiries
                    ORDER BY created_at DESC
                    LIMIT 6
                ) t
            ), '[]'::json),
            'upcoming_events', COALESCE((
                SELECT json_agg(t) FROM (
                    SELECT
                        e.id::text AS id, e.title, e.category, e.chapter, e.event_date,
                        e.start_time, e.venue, e.status, e.max_capacity,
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
                ) t
            ), '[]'::json)
        ) AS payload
        """
    )

    return jsonify(row["payload"])


@dashboard_bp.get("/analytics")
@require_admin
def get_dashboard_analytics():
    row = fetch_one(
        """
        SELECT json_build_object(
            'registration_trend', COALESCE((
                SELECT json_agg(t) FROM (
                    SELECT TO_CHAR(created_at::date, 'YYYY-MM-DD') AS date, COUNT(*)::int AS count
                    FROM public.registrations
                    WHERE created_at >= NOW() - INTERVAL '30 days'
                    GROUP BY created_at::date
                    ORDER BY created_at::date ASC
                ) t
            ), '[]'::json),
            'event_statistics', COALESCE((
                SELECT json_agg(t) FROM (
                    SELECT
                        COALESCE(e.title, r.program) AS label,
                        COUNT(*)::int AS participants
                    FROM public.registrations r
                    LEFT JOIN public.events e ON e.id = r.event_id
                    GROUP BY COALESCE(e.title, r.program)
                    ORDER BY participants DESC
                    LIMIT 10
                ) t
            ), '[]'::json),
            'enquiry_breakdown', COALESCE((
                SELECT json_agg(t) FROM (
                    SELECT status, COUNT(*)::int AS count
                    FROM public.enquiries
                    GROUP BY status
                    ORDER BY count DESC
                ) t
            ), '[]'::json)
        ) AS payload
        """
    )

    return jsonify(row["payload"])
