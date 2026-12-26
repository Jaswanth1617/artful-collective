import re
import uuid
from flask import Blueprint, g, jsonify, request
from backend.auth import log_admin_action, require_admin
from backend.db import execute, fetch_all, fetch_one
from backend.seed_chapters import CHAPTERS
from backend.storage import get_storage_backend

events_bp = Blueprint("admin_events", __name__, url_prefix="/api/admin/events")

VALID_EVENT_STATUSES = {"Draft", "Published", "Unpublished", "Archived"}
VALID_CHAPTERS = {c["id"] for c in CHAPTERS}
VALID_EVENT_TYPES = {"existing", "upcoming"}


def _slugify(title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", (title or "").lower()).strip("-")[:60]
    return f"{base or 'event'}-{uuid.uuid4().hex[:6]}"


def _serialize_event(ev: dict, images: list = None) -> dict:
    imgs = images or []
    uploaded_cover = next((i["url"] for i in imgs if i["is_cover"]), imgs[0]["url"] if imgs else None)
    cover_url = uploaded_cover or ev.get("static_image_url")
    return {
        "id": str(ev["id"]),
        "slug": ev["slug"],
        "chapter": ev.get("chapter") or "chapter-03",
        "event_type": ev.get("event_type") or "upcoming",
        "parent_slug": ev.get("parent_slug"),
        "item_number": ev.get("item_number"),
        "display_order": ev.get("display_order") or 0,
        "title": ev["title"],
        "description": ev["description"],
        "short_summary": ev.get("short_summary"),
        "category": ev["category"],
        "tag": ev.get("tag"),
        "instructor": ev.get("instructor"),
        "schedule_label": ev.get("schedule_label"),
        "cohort_limit": ev.get("cohort_limit"),
        "static_image_url": ev.get("static_image_url"),
        "event_date": ev["event_date"].isoformat() if ev.get("event_date") else None,
        "start_time": ev.get("start_time"),
        "end_time": ev.get("end_time"),
        "venue": ev.get("venue"),
        "registration_start_date": (
            ev["registration_start_date"].isoformat()
            if ev.get("registration_start_date")
            else None
        ),
        "registration_close_date": (
            ev["registration_close_date"].isoformat()
            if ev.get("registration_close_date")
            else None
        ),
        "max_capacity": ev.get("max_capacity"),
        "registered_count": ev.get("registered_count", 0),
        "cover_image_id": str(ev["cover_image_id"]) if ev.get("cover_image_id") else None,
        "cover_image_url": cover_url,
        "status": ev["status"],
        "images": imgs,
        "created_at": ev["created_at"].isoformat() if ev.get("created_at") else None,
        "updated_at": ev["updated_at"].isoformat() if ev.get("updated_at") else None,
    }


@events_bp.get("")
@require_admin
def list_events():
    status = (request.args.get("status") or "").strip()
    chapter = (request.args.get("chapter") or "").strip()
    event_type = (request.args.get("event_type") or "").strip()
    search = (request.args.get("search") or "").strip()

    clauses = ["1=1"]
    params = []
    if status:
        clauses.append("e.status = %s")
        params.append(status)
    if chapter and chapter in VALID_CHAPTERS:
        clauses.append("e.chapter = %s")
        params.append(chapter)
    if event_type and event_type in VALID_EVENT_TYPES:
        clauses.append("e.event_type = %s")
        params.append(event_type)
    if search:
        like = f"%{search}%"
        clauses.append(
            "(e.title ILIKE %s OR e.category ILIKE %s OR COALESCE(e.venue, '') ILIKE %s OR COALESCE(e.instructor, '') ILIKE %s OR COALESCE(e.tag, '') ILIKE %s)"
        )
        params.extend([like, like, like, like, like])

    rows = fetch_all(
        f"""
        SELECT
            e.*,
            (
                SELECT COUNT(*)::int FROM public.registrations r
                WHERE r.event_id = e.id AND r.registration_status != 'Cancelled'
            ) AS registered_count,
            COALESCE((
                SELECT json_agg(
                    json_build_object(
                        'id', ei.id::text,
                        'event_id', ei.event_id::text,
                        'storage_provider', ei.storage_provider,
                        'storage_path', ei.storage_path,
                        'file_name', ei.file_name,
                        'mime_type', ei.mime_type,
                        'file_size_bytes', ei.file_size_bytes,
                        'is_cover', ei.is_cover,
                        'display_order', ei.display_order,
                        'created_at', ei.created_at
                    )
                    ORDER BY ei.is_cover DESC, ei.display_order ASC, ei.created_at ASC
                )
                FROM public.event_images ei
                WHERE ei.event_id = e.id
            ), '[]'::json) AS raw_images
        FROM public.events e
        WHERE {" AND ".join(clauses)}
        ORDER BY e.chapter ASC, e.event_type DESC, e.display_order ASC, e.event_date DESC NULLS LAST, e.created_at DESC
        """,
        params,
    )

    all_raw_imgs = [img for r in rows for img in (r.get("raw_images") or [])]
    signed_map = {}
    if all_raw_imgs:
        storage = get_storage_backend()
        signed_map = storage.get_signed_urls(
            all_raw_imgs, expires_in=3600, access_token=g.access_token
        )

    images_by_event = {}
    for r in rows:
        ev_id = str(r["id"])
        for img in r.get("raw_images") or []:
            images_by_event.setdefault(ev_id, []).append(
                {
                    "id": img["id"],
                    "event_id": img["event_id"],
                    "storage_provider": img["storage_provider"],
                    "file_name": img["file_name"],
                    "mime_type": img["mime_type"],
                    "file_size_bytes": img["file_size_bytes"],
                    "is_cover": img["is_cover"],
                    "display_order": img["display_order"],
                    "url": signed_map.get(img["storage_path"]),
                    "created_at": img["created_at"],
                }
            )

    return jsonify(
        {
            "chapters": CHAPTERS,
            "events": [
                _serialize_event(ev, images_by_event.get(str(ev["id"]), [])) for ev in rows
            ],
        }
    )


def _validate_event_payload(body: dict):
    title = (body.get("title") or "").strip()
    description = (body.get("description") or "").strip()
    category = (body.get("category") or "Workshop").strip()
    status = (body.get("status") or "Draft").strip()
    chapter = (body.get("chapter") or "chapter-03").strip()
    event_type = (body.get("event_type") or "upcoming").strip()

    if not title:
        raise ValueError("Event name is required.")
    if status not in VALID_EVENT_STATUSES:
        raise ValueError("Invalid event status.")
    if chapter not in VALID_CHAPTERS:
        raise ValueError("Invalid chapter selection.")
    if event_type not in VALID_EVENT_TYPES:
        raise ValueError("Invalid event type (must be 'existing' or 'upcoming').")

    max_capacity = body.get("max_capacity")
    if max_capacity in ("", None):
        cap_val = None
    else:
        try:
            cap_val = int(max_capacity)
            if cap_val < 0:
                raise ValueError()
        except (TypeError, ValueError) as exc:
            raise ValueError("Maximum participant capacity must be a non-negative integer.") from exc

    display_order_raw = body.get("display_order")
    try:
        display_order = int(display_order_raw) if display_order_raw not in ("", None) else 0
    except (TypeError, ValueError):
        display_order = 0

    reg_start = body.get("registration_start_date") or None
    reg_close = body.get("registration_close_date") or None
    if reg_start and reg_close and reg_close < reg_start:
        raise ValueError("Registration closing date cannot precede registration start date.")

    return {
        "title": title,
        "description": description,
        "short_summary": (body.get("short_summary") or "").strip() or None,
        "category": category,
        "tag": (body.get("tag") or "").strip() or None,
        "chapter": chapter,
        "event_type": event_type,
        "parent_slug": (body.get("parent_slug") or "").strip() or None,
        "item_number": (body.get("item_number") or "").strip() or None,
        "instructor": (body.get("instructor") or "").strip() or None,
        "schedule_label": (body.get("schedule_label") or "").strip() or None,
        "cohort_limit": (body.get("cohort_limit") or "").strip() or None,
        "static_image_url": (body.get("static_image_url") or "").strip() or None,
        "display_order": display_order,
        "event_date": body.get("event_date") or None,
        "start_time": (body.get("start_time") or "").strip() or None,
        "end_time": (body.get("end_time") or "").strip() or None,
        "venue": (body.get("venue") or "").strip() or None,
        "registration_start_date": reg_start,
        "registration_close_date": reg_close,
        "max_capacity": cap_val,
        "status": status,
    }


@events_bp.post("")
@require_admin
def create_event():
    body = request.get_json(silent=True) or {}
    try:
        data = _validate_event_payload(body)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    slug = _slugify(data["title"])
    created = fetch_one(
        """
        INSERT INTO public.events (
            slug, title, description, short_summary, category, tag,
            chapter, event_type, parent_slug, item_number, instructor, schedule_label,
            cohort_limit, static_image_url, display_order,
            event_date, start_time, end_time, venue,
            registration_start_date, registration_close_date, max_capacity,
            status, created_by
        )
        VALUES (
            %s, %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s, %s,
            %s, %s, %s,
            %s, %s, %s, %s,
            %s, %s, %s,
            %s, %s
        )
        RETURNING *
        """,
        (
            slug,
            data["title"],
            data["description"],
            data["short_summary"],
            data["category"],
            data["tag"],
            data["chapter"],
            data["event_type"],
            data["parent_slug"],
            data["item_number"],
            data["instructor"],
            data["schedule_label"],
            data["cohort_limit"],
            data["static_image_url"],
            data["display_order"],
            data["event_date"],
            data["start_time"],
            data["end_time"],
            data["venue"],
            data["registration_start_date"],
            data["registration_close_date"],
            data["max_capacity"],
            data["status"],
            g.current_admin["id"],
        ),
    )

    log_admin_action(
        action="CREATE_EVENT",
        entity_type="event",
        entity_id=str(created["id"]),
        details={
            "title": created["title"],
            "chapter": created["chapter"],
            "event_type": created["event_type"],
            "status": created["status"],
        },
    )
    return jsonify({"event": _serialize_event(created)}), 201


@events_bp.put("/<event_id>")
@require_admin
def update_event(event_id: str):
    existing = fetch_one("SELECT * FROM public.events WHERE id = %s", (event_id,))
    if not existing:
        return jsonify({"error": "Event not found."}), 404

    body = request.get_json(silent=True) or {}
    try:
        data = _validate_event_payload(body)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    updated = fetch_one(
        """
        UPDATE public.events
        SET title = %s,
            description = %s,
            short_summary = %s,
            category = %s,
            tag = %s,
            chapter = %s,
            event_type = %s,
            parent_slug = %s,
            item_number = %s,
            instructor = %s,
            schedule_label = %s,
            cohort_limit = %s,
            static_image_url = COALESCE(%s, static_image_url),
            display_order = %s,
            event_date = %s,
            start_time = %s,
            end_time = %s,
            venue = %s,
            registration_start_date = %s,
            registration_close_date = %s,
            max_capacity = %s,
            status = %s
        WHERE id = %s
        RETURNING *
        """,
        (
            data["title"],
            data["description"],
            data["short_summary"],
            data["category"],
            data["tag"],
            data["chapter"],
            data["event_type"],
            data["parent_slug"],
            data["item_number"],
            data["instructor"],
            data["schedule_label"],
            data["cohort_limit"],
            data["static_image_url"],
            data["display_order"],
            data["event_date"],
            data["start_time"],
            data["end_time"],
            data["venue"],
            data["registration_start_date"],
            data["registration_close_date"],
            data["max_capacity"],
            data["status"],
            event_id,
        ),
    )

    log_admin_action(
        action="UPDATE_EVENT",
        entity_type="event",
        entity_id=str(event_id),
        details={
            "title": updated["title"],
            "chapter": updated["chapter"],
            "event_type": updated["event_type"],
            "status": updated["status"],
        },
    )
    return jsonify({"event": _serialize_event(updated)})


@events_bp.patch("/<event_id>/status")
@require_admin
def update_event_status(event_id: str):
    body = request.get_json(silent=True) or {}
    status = (body.get("status") or "").strip()
    if status not in VALID_EVENT_STATUSES:
        return jsonify({"error": "Invalid event status."}), 400

    existing = fetch_one("SELECT id, title, status FROM public.events WHERE id = %s", (event_id,))
    if not existing:
        return jsonify({"error": "Event not found."}), 404

    updated = fetch_one(
        "UPDATE public.events SET status = %s WHERE id = %s RETURNING *",
        (status, event_id),
    )

    action_name = "ARCHIVE_EVENT" if status == "Archived" else "UPDATE_EVENT_STATUS"
    log_admin_action(
        action=action_name,
        entity_type="event",
        entity_id=str(event_id),
        details={"title": existing["title"], "from": existing["status"], "to": status},
    )
    return jsonify({"event": _serialize_event(updated)})


@events_bp.delete("/<event_id>")
@require_admin
def delete_event(event_id: str):
    existing = fetch_one("SELECT id, title, status FROM public.events WHERE id = %s", (event_id,))
    if not existing:
        return jsonify({"error": "Event not found."}), 404

    reg_count_row = fetch_one(
        "SELECT COUNT(*)::int AS c FROM public.registrations WHERE event_id = %s",
        (event_id,),
    )
    reg_count = reg_count_row["c"] if reg_count_row else 0
    if reg_count > 0:
        return (
            jsonify(
                {
                    "error": (
                        f"Cannot delete event with {reg_count} existing registration(s). "
                        "Archive or Unpublish this event instead to preserve participant records."
                    ),
                    "has_registrations": True,
                    "registration_count": reg_count,
                }
            ),
            409,
        )

    images = fetch_all(
        "SELECT id, storage_provider, storage_path FROM public.event_images WHERE event_id = %s",
        (event_id,),
    )
    for img in images:
        try:
            storage = get_storage_backend(img["storage_provider"])
            storage.delete(img["storage_path"], access_token=g.access_token)
        except Exception:
            pass

    execute("DELETE FROM public.events WHERE id = %s", (event_id,))

    log_admin_action(
        action="DELETE_EVENT",
        entity_type="event",
        entity_id=str(event_id),
        details={"title": existing["title"], "removed_images": len(images)},
    )
    return jsonify({"success": True})
