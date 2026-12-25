import re
import uuid
from flask import Blueprint, g, jsonify, request
from backend.auth import log_admin_action, require_admin
from backend.db import execute, fetch_all, fetch_one
from backend.storage import get_storage_backend

events_bp = Blueprint("admin_events", __name__, url_prefix="/api/admin/events")

VALID_EVENT_STATUSES = {"Draft", "Published", "Unpublished", "Archived"}


def _slugify(title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", (title or "").lower()).strip("-")[:60]
    return f"{base or 'event'}-{uuid.uuid4().hex[:6]}"


def _serialize_event(ev: dict, images: list = None) -> dict:
    imgs = images or []
    cover_url = next((i["url"] for i in imgs if i["is_cover"]), imgs[0]["url"] if imgs else None)
    return {
        "id": str(ev["id"]),
        "slug": ev["slug"],
        "title": ev["title"],
        "description": ev["description"],
        "category": ev["category"],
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
    search = (request.args.get("search") or "").strip()

    clauses = ["1=1"]
    params = []
    if status:
        clauses.append("e.status = %s")
        params.append(status)
    if search:
        like = f"%{search}%"
        clauses.append("(e.title ILIKE %s OR e.category ILIKE %s OR e.venue ILIKE %s)")
        params.extend([like, like, like])

    rows = fetch_all(
        f"""
        SELECT
            e.*,
            (
                SELECT COUNT(*)::int FROM public.registrations r
                WHERE r.event_id = e.id AND r.registration_status != 'Cancelled'
            ) AS registered_count
        FROM public.events e
        WHERE {" AND ".join(clauses)}
        ORDER BY e.event_date DESC NULLS LAST, e.created_at DESC
        """,
        params,
    )

    event_ids = [r["id"] for r in rows]
    images_by_event = {}
    if event_ids:
        img_rows = fetch_all(
            """
            SELECT * FROM public.event_images
            WHERE event_id = ANY(%s)
            ORDER BY is_cover DESC, display_order ASC, created_at ASC
            """,
            (event_ids,),
        )
        storage = get_storage_backend()
        for img in img_rows:
            signed_url = storage.get_signed_url(
                img["storage_path"],
                mime_type=img["mime_type"],
                expires_in=3600,
                access_token=g.access_token,
            )
            images_by_event.setdefault(str(img["event_id"]), []).append(
                {
                    "id": str(img["id"]),
                    "event_id": str(img["event_id"]),
                    "storage_provider": img["storage_provider"],
                    "file_name": img["file_name"],
                    "mime_type": img["mime_type"],
                    "file_size_bytes": img["file_size_bytes"],
                    "is_cover": img["is_cover"],
                    "display_order": img["display_order"],
                    "url": signed_url,
                    "created_at": img["created_at"].isoformat() if img["created_at"] else None,
                }
            )

    return jsonify(
        {
            "events": [
                _serialize_event(ev, images_by_event.get(str(ev["id"]), [])) for ev in rows
            ]
        }
    )


def _validate_event_payload(body: dict):
    title = (body.get("title") or "").strip()
    description = (body.get("description") or "").strip()
    category = (body.get("category") or "Workshop").strip()
    status = (body.get("status") or "Draft").strip()

    if not title:
        raise ValueError("Event name is required.")
    if status not in VALID_EVENT_STATUSES:
        raise ValueError("Invalid event status.")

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

    reg_start = body.get("registration_start_date") or None
    reg_close = body.get("registration_close_date") or None
    if reg_start and reg_close and reg_close < reg_start:
        raise ValueError("Registration closing date cannot precede registration start date.")

    return {
        "title": title,
        "description": description,
        "category": category,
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
            slug, title, description, category, event_date, start_time, end_time,
            venue, registration_start_date, registration_close_date, max_capacity,
            status, created_by
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING *
        """,
        (
            slug,
            data["title"],
            data["description"],
            data["category"],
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
        details={"title": created["title"], "status": created["status"]},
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
            category = %s,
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
            data["category"],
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
        details={"title": updated["title"], "status": updated["status"]},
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
