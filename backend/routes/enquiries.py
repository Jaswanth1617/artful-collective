from flask import Blueprint, jsonify, request
from backend.auth import log_admin_action, require_admin
from backend.db import execute, fetch_all, fetch_one

enquiries_bp = Blueprint("admin_enquiries", __name__, url_prefix="/api/admin/enquiries")

VALID_ENQUIRY_STATUSES = {"New", "In Progress", "Resolved"}


@enquiries_bp.get("")
@require_admin
def list_enquiries():
    try:
        page = max(1, int(request.args.get("page", 1)))
        limit = min(100, max(1, int(request.args.get("limit", 15))))
    except ValueError:
        return jsonify({"error": "Invalid pagination parameters."}), 400

    search = (request.args.get("search") or "").strip()
    status = (request.args.get("status") or "").strip()

    clauses = ["1=1"]
    params = []
    if status:
        clauses.append("status = %s")
        params.append(status)
    if search:
        like = f"%{search}%"
        clauses.append(
            "(fullname ILIKE %s OR email ILIKE %s OR enquiry_code ILIKE %s OR subject ILIKE %s OR enquiry ILIKE %s)"
        )
        params.extend([like, like, like, like, like])

    where_sql = " AND ".join(clauses)
    total_row = fetch_one(f"SELECT COUNT(*)::int AS total FROM public.enquiries WHERE {where_sql}", params)
    total = total_row["total"] if total_row else 0
    offset = (page - 1) * limit

    rows = fetch_all(
        f"""
        SELECT * FROM public.enquiries
        WHERE {where_sql}
        ORDER BY created_at DESC
        LIMIT %s OFFSET %s
        """,
        params + [limit, offset],
    )

    return jsonify(
        {
            "items": [
                {
                    **row,
                    "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                    "updated_at": row["updated_at"].isoformat() if row["updated_at"] else None,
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


@enquiries_bp.get("/<int:enquiry_id>")
@require_admin
def get_enquiry_detail(enquiry_id: int):
    row = fetch_one("SELECT * FROM public.enquiries WHERE id = %s", (enquiry_id,))
    if not row:
        return jsonify({"error": "Enquiry not found."}), 404
    return jsonify(
        {
            "enquiry": {
                **row,
                "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                "updated_at": row["updated_at"].isoformat() if row["updated_at"] else None,
            }
        }
    )


@enquiries_bp.patch("/<int:enquiry_id>/status")
@require_admin
def update_enquiry_status(enquiry_id: int):
    body = request.get_json(silent=True) or {}
    status = (body.get("status") or "").strip()
    if status not in VALID_ENQUIRY_STATUSES:
        return jsonify({"error": "Status must be New, In Progress, or Resolved."}), 400

    existing = fetch_one("SELECT id, enquiry_code, status FROM public.enquiries WHERE id = %s", (enquiry_id,))
    if not existing:
        return jsonify({"error": "Enquiry not found."}), 404

    updated = fetch_one(
        "UPDATE public.enquiries SET status = %s WHERE id = %s RETURNING *",
        (status, enquiry_id),
    )

    log_admin_action(
        action="UPDATE_ENQUIRY_STATUS",
        entity_type="enquiry",
        entity_id=str(enquiry_id),
        details={"enquiry_code": existing["enquiry_code"], "from": existing["status"], "to": status},
    )
    return jsonify(
        {
            "enquiry": {
                **updated,
                "created_at": updated["created_at"].isoformat() if updated["created_at"] else None,
                "updated_at": updated["updated_at"].isoformat() if updated["updated_at"] else None,
            }
        }
    )


@enquiries_bp.delete("/<int:enquiry_id>")
@require_admin
def delete_enquiry(enquiry_id: int):
    existing = fetch_one("SELECT id, enquiry_code, email FROM public.enquiries WHERE id = %s", (enquiry_id,))
    if not existing:
        return jsonify({"error": "Enquiry not found."}), 404

    execute("DELETE FROM public.enquiries WHERE id = %s", (enquiry_id,))
    log_admin_action(
        action="DELETE_ENQUIRY",
        entity_type="enquiry",
        entity_id=str(enquiry_id),
        details={"enquiry_code": existing["enquiry_code"], "email": existing["email"]},
    )
    return jsonify({"success": True})
