import csv
from io import StringIO
from flask import Blueprint, Response, jsonify, request
from backend.auth import log_admin_action, require_admin
from backend.db import execute, fetch_all, fetch_one

participants_bp = Blueprint("admin_participants", __name__, url_prefix="/api/admin/participants")


def _build_filters():
    clauses = ["1=1"]
    params = []

    q = (request.args.get("search") or "").strip()
    if q:
        like = f"%{q}%"
        clauses.append(
            "(r.fullname ILIKE %s OR r.email ILIKE %s OR r.registration_code ILIKE %s OR r.mobile ILIKE %s)"
        )
        params.extend([like, like, like, like])

    event_id = (request.args.get("event_id") or "").strip()
    if event_id:
        clauses.append("r.event_id = %s")
        params.append(event_id)

    program = (request.args.get("program") or "").strip()
    if program:
        clauses.append("r.program ILIKE %s")
        params.append(f"%{program}%")

    status = (request.args.get("status") or "").strip()
    if status:
        clauses.append("r.registration_status = %s")
        params.append(status)

    date_from = (request.args.get("date_from") or "").strip()
    if date_from:
        clauses.append("r.created_at::date >= %s::date")
        params.append(date_from)

    date_to = (request.args.get("date_to") or "").strip()
    if date_to:
        clauses.append("r.created_at::date <= %s::date")
        params.append(date_to)

    return " AND ".join(clauses), params


def _safe_csv_cell(val) -> str:
    text = "" if val is None else str(val)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


@participants_bp.get("")
@require_admin
def list_participants():
    """Returns paginated, non-sensitive summary fields only."""
    try:
        page = max(1, int(request.args.get("page", 1)))
        limit = min(100, max(1, int(request.args.get("limit", 15))))
    except ValueError:
        return jsonify({"error": "Invalid pagination parameters."}), 400

    where_sql, params = _build_filters()
    offset = (page - 1) * limit

    total_row = fetch_one(
        f"SELECT COUNT(*)::int AS total FROM public.registrations r WHERE {where_sql}",
        params,
    )
    total = total_row["total"] if total_row else 0

    rows = fetch_all(
        f"""
        SELECT
            r.id, r.registration_code, r.event_id,
            COALESCE(e.title, r.program) AS event_name,
            r.fullname, r.email, r.mobile, r.city, r.program, r.batch,
            r.registration_status, r.payment_status, r.created_at
        FROM public.registrations r
        LEFT JOIN public.events e ON e.id = r.event_id
        WHERE {where_sql}
        ORDER BY r.created_at DESC
        LIMIT %s OFFSET %s
        """,
        params + [limit, offset],
    )

    return jsonify(
        {
            "items": [
                {
                    **row,
                    "event_id": str(row["event_id"]) if row["event_id"] else None,
                    "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                }
                for row in rows
            ],
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "total_pages": max(1, (total + limit - 1) // limit),
            },
        }
    )


@participants_bp.get("/export")
@require_admin
def export_participants_csv():
    where_sql, params = _build_filters()
    rows = fetch_all(
        f"""
        SELECT
            r.registration_code, r.fullname, r.preferred_name, r.age, r.gender,
            r.email, r.mobile, r.city, r.state, r.pincode,
            r.edu_category, r.education_work, r.department_course,
            COALESCE(e.title, r.program) AS event_name,
            r.program, r.batch, r.experience, r.languages,
            r.registration_status, r.payment_status, r.created_at
        FROM public.registrations r
        LEFT JOIN public.events e ON e.id = r.event_id
        WHERE {where_sql}
        ORDER BY r.created_at DESC
        """,
        params,
    )

    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Registration ID",
            "Full Name",
            "Preferred Name",
            "Age",
            "Gender",
            "Email",
            "Phone",
            "City",
            "State",
            "PIN Code",
            "Education Category",
            "Institution/Workplace",
            "Department/Course",
            "Event / Program",
            "Art Forms",
            "Batch / Duration",
            "Previous Experience",
            "Languages",
            "Registration Status",
            "Payment Status",
            "Registration Date",
        ]
    )

    for r in rows:
        writer.writerow(
            [
                _safe_csv_cell(r["registration_code"]),
                _safe_csv_cell(r["fullname"]),
                _safe_csv_cell(r["preferred_name"]),
                _safe_csv_cell(r["age"]),
                _safe_csv_cell(r["gender"]),
                _safe_csv_cell(r["email"]),
                _safe_csv_cell(r["mobile"]),
                _safe_csv_cell(r["city"]),
                _safe_csv_cell(r["state"]),
                _safe_csv_cell(r["pincode"]),
                _safe_csv_cell(r["edu_category"]),
                _safe_csv_cell(r["education_work"]),
                _safe_csv_cell(r["department_course"]),
                _safe_csv_cell(r["event_name"]),
                _safe_csv_cell(r["program"]),
                _safe_csv_cell(r["batch"]),
                _safe_csv_cell(r["experience"]),
                _safe_csv_cell(r["languages"]),
                _safe_csv_cell(r["registration_status"]),
                _safe_csv_cell(r["payment_status"]),
                _safe_csv_cell(r["created_at"].isoformat() if r["created_at"] else ""),
            ]
        )

    log_admin_action(
        action="EXPORT_PARTICIPANTS_CSV",
        entity_type="registration",
        details={"exported_count": len(rows)},
    )

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": 'attachment; filename="artful-participants.csv"'},
    )


@participants_bp.get("/<int:reg_id>")
@require_admin
def get_participant_detail(reg_id: int):
    """Returns full participant details including sensitive health, emergency, and guardian records."""
    row = fetch_one(
        """
        SELECT
            r.*,
            e.title AS event_title,
            h.disability, h.disability_type, h.accessibility_support,
            h.health_conditions, h.health_allergies, h.health_injuries, h.health_meds,
            ec.emergency_name, ec.emergency_relationship, ec.emergency_phone, ec.emergency_alt_phone,
            gc.is_minor, gc.parent_name, gc.parent_relationship, gc.parent_phone, gc.parent_email,
            gc.parent_signature, gc.consents, gc.participant_sig_name, gc.participant_sig, gc.sig_date
        FROM public.registrations r
        LEFT JOIN public.events e ON e.id = r.event_id
        LEFT JOIN public.health_accessibility h ON h.registration_id = r.id
        LEFT JOIN public.emergency_contacts ec ON ec.registration_id = r.id
        LEFT JOIN public.guardian_consents gc ON gc.registration_id = r.id
        WHERE r.id = %s
        """,
        (reg_id,),
    )

    if not row:
        return jsonify({"error": "Participant registration not found."}), 404

    return jsonify(
        {
            "participant": {
                "id": row["id"],
                "registration_code": row["registration_code"],
                "event_id": str(row["event_id"]) if row["event_id"] else None,
                "event_title": row["event_title"] or row["program"],
                "fullname": row["fullname"],
                "preferred_name": row["preferred_name"],
                "dob": row["dob"].isoformat() if row["dob"] else None,
                "age": row["age"],
                "gender": row["gender"],
                "photograph_name": row["photograph_name"],
                "mobile": row["mobile"],
                "email": row["email"],
                "address": row["address"],
                "city": row["city"],
                "state": row["state"],
                "pincode": row["pincode"],
                "edu_category": row["edu_category"],
                "education_work": row["education_work"],
                "department_course": row["department_course"],
                "program": row["program"],
                "batch": row["batch"],
                "experience": row["experience"],
                "experience_details": row["experience_details"],
                "languages": row["languages"],
                "interests": row["interests"],
                "goals": row["goals"],
                "referral": row["referral"],
                "whyjoin": row["whyjoin"],
                "registration_status": row["registration_status"],
                "payment_status": row["payment_status"],
                "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                "updated_at": row["updated_at"].isoformat() if row["updated_at"] else None,
                "sensitive": {
                    "health_accessibility": {
                        "disability": row["disability"],
                        "disability_type": row["disability_type"],
                        "accessibility_support": row["accessibility_support"],
                        "health_conditions": row["health_conditions"],
                        "health_allergies": row["health_allergies"],
                        "health_injuries": row["health_injuries"],
                        "health_meds": row["health_meds"],
                    },
                    "emergency_contact": {
                        "emergency_name": row["emergency_name"],
                        "emergency_relationship": row["emergency_relationship"],
                        "emergency_phone": row["emergency_phone"],
                        "emergency_alt_phone": row["emergency_alt_phone"],
                    },
                    "guardian_consent": {
                        "is_minor": row["is_minor"],
                        "parent_name": row["parent_name"],
                        "parent_relationship": row["parent_relationship"],
                        "parent_phone": row["parent_phone"],
                        "parent_email": row["parent_email"],
                        "parent_signature": row["parent_signature"],
                        "consents": row["consents"],
                        "participant_sig_name": row["participant_sig_name"],
                        "participant_sig": row["participant_sig"],
                        "sig_date": row["sig_date"].isoformat() if row["sig_date"] else None,
                    },
                },
            }
        }
    )


@participants_bp.patch("/<int:reg_id>/status")
@require_admin
def update_participant_status(reg_id: int):
    body = request.get_json(silent=True) or {}
    reg_status = body.get("registration_status")
    pay_status = body.get("payment_status")

    if reg_status and reg_status not in ("Pending", "Confirmed", "Waitlisted", "Cancelled"):
        return jsonify({"error": "Invalid registration_status."}), 400
    if pay_status and pay_status not in ("N/A", "Pending", "Paid", "Exempt"):
        return jsonify({"error": "Invalid payment_status."}), 400
    if not reg_status and not pay_status:
        return jsonify({"error": "Provide registration_status or payment_status."}), 400

    existing = fetch_one("SELECT id, registration_code FROM public.registrations WHERE id = %s", (reg_id,))
    if not existing:
        return jsonify({"error": "Participant registration not found."}), 404

    execute(
        """
        UPDATE public.registrations
        SET registration_status = COALESCE(%s, registration_status),
            payment_status = COALESCE(%s, payment_status)
        WHERE id = %s
        """,
        (reg_status, pay_status, reg_id),
    )

    log_admin_action(
        action="UPDATE_PARTICIPANT_STATUS",
        entity_type="registration",
        entity_id=str(reg_id),
        details={
            "registration_code": existing["registration_code"],
            "registration_status": reg_status,
            "payment_status": pay_status,
        },
    )
    return jsonify({"success": True})


@participants_bp.delete("/<int:reg_id>")
@require_admin
def delete_participant(reg_id: int):
    existing = fetch_one(
        "SELECT id, registration_code, fullname, email FROM public.registrations WHERE id = %s",
        (reg_id,),
    )
    if not existing:
        return jsonify({"error": "Participant registration not found."}), 404

    execute("DELETE FROM public.registrations WHERE id = %s", (reg_id,))

    log_admin_action(
        action="DELETE_PARTICIPANT",
        entity_type="registration",
        entity_id=str(reg_id),
        details={
            "registration_code": existing["registration_code"],
            "fullname": existing["fullname"],
            "email": existing["email"],
        },
    )
    return jsonify({"success": True})
