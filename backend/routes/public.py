from flask import Blueprint, Response, jsonify, request
from backend.config import Config
from backend.db import fetch_all, fetch_one, get_conn
from backend.mailer import send_notification_email
from backend.seed_chapters import CHAPTERS
from backend.storage import get_storage_backend, verify_media_proxy_token

public_bp = Blueprint("public", __name__)


@public_bp.get("/api/health")
def health_check():
    try:
        row = fetch_one("SELECT 1 AS ok")
        return jsonify({"status": "ok", "database": bool(row and row.get("ok") == 1)})
    except Exception as exc:
        return jsonify({"status": "error", "error": str(exc)}), 500


@public_bp.get("/api/public/events")
def list_published_events():
    events = fetch_all(
        """
        SELECT
            e.id, e.slug, e.title, e.description, e.short_summary, e.category, e.tag,
            e.chapter, e.event_type, e.parent_slug, e.item_number, e.instructor, e.schedule_label,
            e.cohort_limit, e.static_image_url, e.display_order,
            e.event_date, e.start_time, e.end_time, e.venue,
            e.registration_start_date, e.registration_close_date,
            e.max_capacity, e.status, e.created_at,
            (
                SELECT COUNT(*)::int FROM public.registrations r
                WHERE r.event_id = e.id AND r.registration_status != 'Cancelled'
            ) AS registered_count
        FROM public.events e
        WHERE e.status = 'Published'
        ORDER BY e.chapter ASC, e.display_order ASC, e.event_date ASC NULLS LAST, e.created_at DESC
        """
    )

    event_ids = [ev["id"] for ev in events]
    images_by_event = {}
    if event_ids:
        images = fetch_all(
            """
            SELECT id, event_id, storage_provider, bucket_name, storage_path,
                   file_name, mime_type, is_cover, display_order
            FROM public.event_images
            WHERE event_id = ANY(%s)
            ORDER BY is_cover DESC, display_order ASC, created_at ASC
            """,
            (event_ids,),
        )
        storage = get_storage_backend()
        for img in images:
            signed_url = storage.get_signed_url(
                img["storage_path"], mime_type=img["mime_type"], expires_in=3600
            )
            item = {
                "id": str(img["id"]),
                "file_name": img["file_name"],
                "is_cover": img["is_cover"],
                "url": signed_url,
            }
            images_by_event.setdefault(str(img["event_id"]), []).append(item)

    upcoming_events = []
    existing_events = []
    for ev in events:
        ev_id = str(ev["id"])
        imgs = images_by_event.get(ev_id, [])
        uploaded_cover = next((i["url"] for i in imgs if i["is_cover"]), imgs[0]["url"] if imgs else None)
        cover = uploaded_cover or ev.get("static_image_url")
        serialized = {
            "id": ev_id,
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
            "event_date": ev["event_date"].isoformat() if ev["event_date"] else None,
            "start_time": ev["start_time"],
            "end_time": ev["end_time"],
            "venue": ev["venue"],
            "registration_start_date": (
                ev["registration_start_date"].isoformat()
                if ev["registration_start_date"]
                else None
            ),
            "registration_close_date": (
                ev["registration_close_date"].isoformat()
                if ev["registration_close_date"]
                else None
            ),
            "max_capacity": ev["max_capacity"],
            "registered_count": ev["registered_count"],
            "cover_image_url": cover,
            "images": imgs,
        }
        if serialized["event_type"] == "existing":
            existing_events.append(serialized)
        else:
            upcoming_events.append(serialized)

    return jsonify(
        {
            "chapters": CHAPTERS,
            "events": upcoming_events,
            "upcoming_events": upcoming_events,
            "existing_events": existing_events,
        }
    )


@public_bp.get("/api/storage/signed/<token>")
def serve_signed_media(token: str):
    try:
        data = verify_media_proxy_token(token, max_age=3600)
    except ValueError as err:
        return jsonify({"error": str(err)}), 403

    storage_path = data["path"]
    mime_type = data.get("mime", "image/jpeg")

    # Verify image belongs to a published event or was explicitly tokenized by an admin
    img = fetch_one(
        """
        SELECT ei.id, e.status
        FROM public.event_images ei
        JOIN public.events e ON e.id = ei.event_id
        WHERE ei.storage_path = %s
        """,
        (storage_path,),
    )
    if not img:
        return jsonify({"error": "Image not found."}), 404

    storage = get_storage_backend()
    try:
        raw_bytes = storage.download_bytes(storage_path)
    except Exception as exc:
        return jsonify({"error": f"Unable to fetch media: {exc}"}), 502

    return Response(
        raw_bytes,
        mimetype=mime_type,
        headers={"Cache-Control": "private, max-age=1800"},
    )


@public_bp.post("/api/public/registrations")
def submit_public_registration():
    body = request.get_json(silent=True) or {}
    fullname = (body.get("fullname") or "").strip()
    mobile = (body.get("mobile") or "").strip()
    email = (body.get("email") or "").strip()
    program = (body.get("program") or "").strip()

    if not fullname or not mobile or not email or not program:
        return jsonify({"error": "fullname, mobile, email, and program are required."}), 400

    age = body.get("age")
    try:
        age_val = int(age) if age not in (None, "") else None
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid age value."}), 400

    event_id = body.get("event_id") or None
    if event_id:
        ev = fetch_one(
            "SELECT id, max_capacity, status FROM public.events WHERE id = %s",
            (event_id,),
        )
        if not ev or ev["status"] != "Published":
            return jsonify({"error": "Selected event is not open for registration."}), 400
        if ev["max_capacity"] is not None:
            cnt_row = fetch_one(
                """
                SELECT COUNT(*)::int AS c FROM public.registrations
                WHERE event_id = %s AND registration_status != 'Cancelled'
                """,
                (event_id,),
            )
            if cnt_row and cnt_row["c"] >= ev["max_capacity"]:
                return jsonify({"error": "This event has reached maximum capacity."}), 409

    is_minor = bool(age_val is not None and age_val < 18)

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO public.registrations (
                    event_id, fullname, preferred_name, dob, age, gender, photograph_name,
                    mobile, email, address, city, state, pincode,
                    edu_category, education_work, department_course,
                    program, batch, experience, experience_details,
                    languages, interests, goals, referral, whyjoin
                )
                VALUES (
                    %s, %s, %s, NULLIF(%s, '')::date, %s, %s, %s,
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s, %s,
                    %s, %s, %s, %s, %s
                )
                RETURNING id, registration_code
                """,
                (
                    event_id,
                    fullname,
                    body.get("preferred_name"),
                    body.get("dob") or "",
                    age_val,
                    body.get("gender"),
                    body.get("photograph_name"),
                    mobile,
                    email,
                    body.get("address"),
                    body.get("city"),
                    body.get("state"),
                    body.get("pincode"),
                    body.get("edu_category"),
                    body.get("education_work"),
                    body.get("department_course"),
                    program,
                    body.get("batch"),
                    body.get("experience"),
                    body.get("experience_details"),
                    body.get("languages"),
                    body.get("interests"),
                    body.get("goals"),
                    body.get("referral"),
                    body.get("whyjoin"),
                ),
            )
            reg = cur.fetchone()
            reg_id = reg["id"]

            cur.execute(
                """
                INSERT INTO public.health_accessibility (
                    registration_id, disability, disability_type, accessibility_support,
                    health_conditions, health_allergies, health_injuries, health_meds
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    reg_id,
                    body.get("disability"),
                    body.get("disability_type"),
                    body.get("accessibility_support"),
                    body.get("health_conditions"),
                    body.get("health_allergies"),
                    body.get("health_injuries"),
                    body.get("health_meds"),
                ),
            )

            cur.execute(
                """
                INSERT INTO public.emergency_contacts (
                    registration_id, emergency_name, emergency_relationship,
                    emergency_phone, emergency_alt_phone
                )
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    reg_id,
                    body.get("emergency_name"),
                    body.get("emergency_relationship"),
                    body.get("emergency_phone"),
                    body.get("emergency_alt_phone"),
                ),
            )

            cur.execute(
                """
                INSERT INTO public.guardian_consents (
                    registration_id, is_minor, parent_name, parent_relationship,
                    parent_phone, parent_email, parent_signature,
                    consents, participant_sig_name, participant_sig, sig_date
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NULLIF(%s, '')::date)
                """,
                (
                    reg_id,
                    is_minor,
                    body.get("parent_name"),
                    body.get("parent_relationship"),
                    body.get("parent_phone"),
                    body.get("parent_email"),
                    body.get("parent_signature"),
                    body.get("consents"),
                    body.get("participant_sig_name"),
                    body.get("participant_sig"),
                    body.get("sig_date") or "",
                ),
            )

    return jsonify({"success": True, "id": reg["id"], "registration_code": reg["registration_code"]}), 201


@public_bp.post("/api/public/enquiries")
def submit_public_enquiry():
    body = request.get_json(silent=True) or {}
    fullname = (body.get("fullname") or "").strip()
    email = (body.get("email") or "").strip()
    phone = (body.get("phone") or "").strip()
    city = (body.get("city") or "").strip()
    role = (body.get("role") or "").strip()
    interests = (body.get("interests") or "").strip()
    enquiry = (body.get("enquiry") or "").strip()
    subject = (body.get("subject") or f"{role} — {interests}"[:120] or "General Enquiry").strip()
    contact_method = (body.get("contact_method") or "Email").strip()

    if not fullname or not email or not phone or not enquiry:
        return jsonify({"error": "fullname, email, phone, and enquiry are required."}), 400

    row = fetch_one(
        """
        INSERT INTO public.enquiries (
            fullname, email, phone, city, role, interests, subject, enquiry, contact_method, status
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'New')
        RETURNING id, enquiry_code
        """,
        (fullname, email, phone, city, role, interests, subject, enquiry, contact_method),
    )

    return jsonify({"success": True, "id": row["id"], "enquiry_code": row["enquiry_code"]}), 201


@public_bp.post("/api/public/notify")
def notify_admin_on_submission():
    body = request.get_json(silent=True) or {}
    form_type = (body.get("form_type") or "").strip().lower()
    payload = body.get("payload")
    if form_type not in {"registration", "enquiry", "subscription"}:
        return jsonify({"error": "Invalid form_type."}), 400
    if not isinstance(payload, dict):
        return jsonify({"error": "payload object is required."}), 400

    try:
        result = send_notification_email(form_type, payload)
    except Exception as exc:
        return jsonify({"sent": False, "error": str(exc)}), 502

    return jsonify(result), 200
