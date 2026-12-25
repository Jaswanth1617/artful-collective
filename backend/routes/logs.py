from flask import Blueprint, jsonify, request
from backend.auth import require_admin
from backend.db import fetch_all, fetch_one

logs_bp = Blueprint("admin_logs", __name__, url_prefix="/api/admin/activity-logs")


@logs_bp.get("")
@require_admin
def list_activity_logs():
    try:
        page = max(1, int(request.args.get("page", 1)))
        limit = min(100, max(1, int(request.args.get("limit", 25))))
    except ValueError:
        return jsonify({"error": "Invalid pagination parameters."}), 400

    action = (request.args.get("action") or "").strip()
    entity_type = (request.args.get("entity_type") or "").strip()
    search = (request.args.get("search") or "").strip()

    clauses = ["1=1"]
    params = []
    if action:
        clauses.append("action = %s")
        params.append(action)
    if entity_type:
        clauses.append("entity_type = %s")
        params.append(entity_type)
    if search:
        like = f"%{search}%"
        clauses.append("(admin_email ILIKE %s OR action ILIKE %s OR entity_type ILIKE %s)")
        params.extend([like, like, like])

    where_sql = " AND ".join(clauses)
    total_row = fetch_one(
        f"SELECT COUNT(*)::int AS total FROM public.admin_activity_logs WHERE {where_sql}",
        params,
    )
    total = total_row["total"] if total_row else 0
    offset = (page - 1) * limit

    rows = fetch_all(
        f"""
        SELECT * FROM public.admin_activity_logs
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
                    "admin_id": str(row["admin_id"]) if row["admin_id"] else None,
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
