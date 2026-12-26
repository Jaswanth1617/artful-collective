from flask import Blueprint, g, jsonify, request
from backend.auth import log_admin_action, require_admin
from backend.db import execute, fetch_all, fetch_one
from backend.storage import get_storage_backend, validate_image_upload

images_bp = Blueprint("admin_images", __name__, url_prefix="/api/admin")


def _serialize_image(img: dict, access_token: str = None) -> dict:
    storage = get_storage_backend(img["storage_provider"])
    signed_url = storage.get_signed_url(
        img["storage_path"],
        mime_type=img["mime_type"],
        expires_in=3600,
        access_token=access_token,
    )
    return {
        "id": str(img["id"]),
        "event_id": str(img["event_id"]),
        "event_title": img.get("event_title"),
        "storage_provider": img["storage_provider"],
        "bucket_name": img["bucket_name"],
        "storage_path": img["storage_path"],
        "file_name": img["file_name"],
        "mime_type": img["mime_type"],
        "file_size_bytes": img["file_size_bytes"],
        "is_cover": img["is_cover"],
        "display_order": img["display_order"],
        "url": signed_url,
        "created_at": img["created_at"].isoformat() if img.get("created_at") else None,
    }


@images_bp.get("/images")
@require_admin
def list_all_images():
    event_id = (request.args.get("event_id") or "").strip()
    clauses = ["1=1"]
    params = []
    if event_id:
        clauses.append("ei.event_id = %s")
        params.append(event_id)

    rows = fetch_all(
        f"""
        SELECT ei.*, e.title AS event_title
        FROM public.event_images ei
        JOIN public.events e ON e.id = ei.event_id
        WHERE {" AND ".join(clauses)}
        ORDER BY ei.created_at DESC
        """,
        params,
    )

    signed_by_provider = {}
    grouped = {}
    for r in rows:
        grouped.setdefault(r["storage_provider"], []).append(r)
    for provider, items in grouped.items():
        storage = get_storage_backend(provider)
        signed_by_provider.update(
            storage.get_signed_urls(items, expires_in=3600, access_token=g.access_token)
        )

    return jsonify(
        {
            "images": [
                {
                    "id": str(img["id"]),
                    "event_id": str(img["event_id"]),
                    "event_title": img.get("event_title"),
                    "storage_provider": img["storage_provider"],
                    "bucket_name": img["bucket_name"],
                    "storage_path": img["storage_path"],
                    "file_name": img["file_name"],
                    "mime_type": img["mime_type"],
                    "file_size_bytes": img["file_size_bytes"],
                    "is_cover": img["is_cover"],
                    "display_order": img["display_order"],
                    "url": signed_by_provider.get(img["storage_path"]),
                    "created_at": img["created_at"].isoformat() if img.get("created_at") else None,
                }
                for img in rows
            ]
        }
    )


@images_bp.post("/events/<event_id>/images")
@require_admin
def upload_event_images(event_id: str):
    event = fetch_one("SELECT id, title FROM public.events WHERE id = %s", (event_id,))
    if not event:
        return jsonify({"error": "Event not found."}), 404

    files = request.files.getlist("images") or request.files.getlist("image") or request.files.getlist("file")
    if not files:
        return jsonify({"error": "No image files uploaded."}), 400

    is_cover_flag = str(request.form.get("is_cover", "")).lower() in ("1", "true", "yes")
    if is_cover_flag and len(files) > 1:
        # Only first file becomes cover when uploading multiple with cover toggle
        pass

    storage = get_storage_backend()
    uploaded_records = []

    for idx, f in enumerate(files):
        try:
            validated = validate_image_upload(f)
        except ValueError as err:
            return jsonify({"error": f"{f.filename}: {err}"}), 400

        storage_path = f"events/{event_id}/{validated['file_name']}"
        try:
            stored = storage.upload(
                validated["bytes"],
                storage_path,
                validated["mime_type"],
                access_token=g.access_token,
            )
        except Exception as exc:
            return jsonify({"error": str(exc)}), 502

        mark_cover = is_cover_flag and idx == 0
        if mark_cover:
            execute("UPDATE public.event_images SET is_cover = FALSE WHERE event_id = %s", (event_id,))

        row = fetch_one(
            """
            INSERT INTO public.event_images (
                event_id, storage_provider, bucket_name, storage_path,
                file_name, mime_type, file_size_bytes, is_cover, display_order, uploaded_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING *
            """,
            (
                event_id,
                stored["storage_provider"],
                stored["bucket_name"],
                stored["storage_path"],
                validated["file_name"],
                validated["mime_type"],
                validated["size_bytes"],
                mark_cover,
                idx,
                g.current_admin["id"],
            ),
        )

        if mark_cover:
            execute(
                "UPDATE public.events SET cover_image_id = %s, cover_storage_path = %s WHERE id = %s",
                (row["id"], row["storage_path"], event_id),
            )

        row["event_title"] = event["title"]
        uploaded_records.append(_serialize_image(row, g.access_token))

    log_admin_action(
        action="UPLOAD_EVENT_IMAGES",
        entity_type="event_image",
        entity_id=str(event_id),
        details={
            "event_title": event["title"],
            "count": len(uploaded_records),
            "files": [r["file_name"] for r in uploaded_records],
        },
    )

    return jsonify({"images": uploaded_records}), 201


@images_bp.put("/images/<image_id>/replace")
@require_admin
def replace_event_image(image_id: str):
    existing = fetch_one(
        """
        SELECT ei.*, e.title AS event_title
        FROM public.event_images ei
        JOIN public.events e ON e.id = ei.event_id
        WHERE ei.id = %s
        """,
        (image_id,),
    )
    if not existing:
        return jsonify({"error": "Image record not found."}), 404

    file_storage = request.files.get("image") or request.files.get("file")
    try:
        validated = validate_image_upload(file_storage)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    storage = get_storage_backend(existing["storage_provider"])
    new_path = f"events/{existing['event_id']}/{validated['file_name']}"

    try:
        stored = storage.upload(
            validated["bytes"],
            new_path,
            validated["mime_type"],
            access_token=g.access_token,
        )
        storage.delete(existing["storage_path"], access_token=g.access_token)
    except Exception as exc:
        return jsonify({"error": str(exc)}), 502

    updated = fetch_one(
        """
        UPDATE public.event_images
        SET storage_provider = %s,
            bucket_name = %s,
            storage_path = %s,
            file_name = %s,
            mime_type = %s,
            file_size_bytes = %s
        WHERE id = %s
        RETURNING *
        """,
        (
            stored["storage_provider"],
            stored["bucket_name"],
            stored["storage_path"],
            validated["file_name"],
            validated["mime_type"],
            validated["size_bytes"],
            image_id,
        ),
    )

    if existing["is_cover"]:
        execute(
            "UPDATE public.events SET cover_storage_path = %s WHERE id = %s",
            (updated["storage_path"], existing["event_id"]),
        )

    updated["event_title"] = existing["event_title"]
    log_admin_action(
        action="REPLACE_EVENT_IMAGE",
        entity_type="event_image",
        entity_id=str(image_id),
        details={"old_file": existing["file_name"], "new_file": updated["file_name"]},
    )
    return jsonify({"image": _serialize_image(updated, g.access_token)})


@images_bp.patch("/images/<image_id>/cover")
@require_admin
def set_cover_image(image_id: str):
    existing = fetch_one("SELECT * FROM public.event_images WHERE id = %s", (image_id,))
    if not existing:
        return jsonify({"error": "Image record not found."}), 404

    execute(
        "UPDATE public.event_images SET is_cover = FALSE WHERE event_id = %s",
        (existing["event_id"],),
    )
    updated = fetch_one(
        "UPDATE public.event_images SET is_cover = TRUE WHERE id = %s RETURNING *",
        (image_id,),
    )
    execute(
        "UPDATE public.events SET cover_image_id = %s, cover_storage_path = %s WHERE id = %s",
        (updated["id"], updated["storage_path"], existing["event_id"]),
    )

    log_admin_action(
        action="SET_EVENT_COVER_IMAGE",
        entity_type="event_image",
        entity_id=str(image_id),
        details={"event_id": str(existing["event_id"]), "file_name": existing["file_name"]},
    )
    return jsonify({"image": _serialize_image(updated, g.access_token)})


@images_bp.delete("/images/<image_id>")
@require_admin
def delete_event_image(image_id: str):
    existing = fetch_one("SELECT * FROM public.event_images WHERE id = %s", (image_id,))
    if not existing:
        return jsonify({"error": "Image record not found."}), 404

    storage = get_storage_backend(existing["storage_provider"])
    try:
        storage.delete(existing["storage_path"], access_token=g.access_token)
    except Exception as exc:
        return jsonify({"error": f"Failed to delete file from storage: {exc}"}), 502

    execute("DELETE FROM public.event_images WHERE id = %s", (image_id,))

    if existing["is_cover"]:
        execute(
            "UPDATE public.events SET cover_image_id = NULL, cover_storage_path = NULL WHERE id = %s",
            (existing["event_id"],),
        )

    log_admin_action(
        action="DELETE_EVENT_IMAGE",
        entity_type="event_image",
        entity_id=str(image_id),
        details={"event_id": str(existing["event_id"]), "file_name": existing["file_name"]},
    )
    return jsonify({"success": True})
