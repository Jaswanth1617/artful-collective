from flask import Blueprint, g, jsonify
from backend.auth import invalidate_auth_cache, log_admin_action, require_admin
from backend.db import execute

auth_bp = Blueprint("admin_auth", __name__, url_prefix="/api/admin/auth")


@auth_bp.get("/me")
@require_admin
def get_current_admin():
    admin = g.current_admin
    return jsonify(
        {
            "admin": {
                "id": str(admin["id"]),
                "auth_user_id": str(admin["auth_user_id"]),
                "email": admin["email"],
                "full_name": admin["full_name"],
                "role": admin["role"],
                "is_active": admin["is_active"],
                "last_login_at": (
                    admin["last_login_at"].isoformat() if admin.get("last_login_at") else None
                ),
                "created_at": (
                    admin["created_at"].isoformat() if admin.get("created_at") else None
                ),
            }
        }
    )


@auth_bp.post("/login-audit")
@require_admin
def record_login_audit():
    admin = g.current_admin
    execute(
        "UPDATE public.admins SET last_login_at = NOW() WHERE id = %s",
        (admin["id"],),
    )
    log_admin_action(
        action="ADMIN_LOGIN",
        entity_type="admin_session",
        entity_id=str(admin["id"]),
        details={"email": admin["email"], "role": admin["role"]},
    )
    return jsonify({"success": True})


@auth_bp.post("/logout-audit")
@require_admin
def record_logout_audit():
    admin = g.current_admin
    invalidate_auth_cache(auth_user_id=str(admin["auth_user_id"]), token=g.access_token)
    log_admin_action(
        action="ADMIN_LOGOUT",
        entity_type="admin_session",
        entity_id=str(admin["id"]),
        details={"email": admin["email"], "role": admin["role"]},
    )
    return jsonify({"success": True})
