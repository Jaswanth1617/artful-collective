import json
import uuid
import bcrypt
from flask import Blueprint, g, jsonify, request
import requests
from backend.auth import invalidate_auth_cache, log_admin_action, require_super_admin
from backend.config import Config
from backend.db import execute, fetch_all, fetch_one, get_conn

accounts_bp = Blueprint("admin_accounts", __name__, url_prefix="/api/admin/accounts")


def _create_supabase_auth_user(email: str, password: str, full_name: str) -> str:
    base_url = Config.SUPABASE_URL.rstrip("/")
    if Config.SUPABASE_SERVICE_ROLE_KEY:
        res = requests.post(
            f"{base_url}/auth/v1/admin/users",
            headers={
                "Authorization": f"Bearer {Config.SUPABASE_SERVICE_ROLE_KEY}",
                "apikey": Config.SUPABASE_SERVICE_ROLE_KEY,
                "Content-Type": "application/json",
            },
            json={
                "email": email,
                "password": password,
                "email_confirm": True,
                "user_metadata": {"full_name": full_name},
            },
            timeout=12,
        )
        if res.status_code not in (200, 201):
            msg = res.json().get("msg") or res.json().get("message") or res.text
            raise RuntimeError(f"Failed to create auth user: {msg}")
        return res.json()["id"]

    # Provision directly in Supabase Auth schema via DATABASE_URL when service-role key is not set
    user_id = str(uuid.uuid4())
    pw_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")
    raw_user_meta = json.dumps(
        {
            "sub": user_id,
            "email": email,
            "full_name": full_name,
            "email_verified": True,
            "phone_verified": False,
        }
    )
    raw_app_meta = json.dumps({"provider": "email", "providers": ["email"]})

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO auth.users (
                    instance_id, id, aud, role, email, encrypted_password,
                    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                    created_at, updated_at, confirmation_token, email_change,
                    email_change_token_new, recovery_token
                )
                VALUES (
                    '00000000-0000-0000-0000-000000000000', %s::uuid, 'authenticated', 'authenticated',
                    %s, %s, NOW(), %s::jsonb, %s::jsonb,
                    NOW(), NOW(), '', '', '', ''
                )
                """,
                (user_id, email, pw_hash, raw_app_meta, raw_user_meta),
            )
            cur.execute(
                """
                INSERT INTO auth.identities (
                    id, user_id, identity_data, provider, provider_id,
                    last_sign_in_at, created_at, updated_at
                )
                VALUES (
                    gen_random_uuid(), %s::uuid, %s::jsonb, 'email', %s,
                    NOW(), NOW(), NOW()
                )
                """,
                (user_id, raw_user_meta, user_id),
            )

    return user_id


def _delete_supabase_auth_user(auth_user_id: str) -> None:
    if Config.SUPABASE_SERVICE_ROLE_KEY:
        base_url = Config.SUPABASE_URL.rstrip("/")
        requests.delete(
            f"{base_url}/auth/v1/admin/users/{auth_user_id}",
            headers={
                "Authorization": f"Bearer {Config.SUPABASE_SERVICE_ROLE_KEY}",
                "apikey": Config.SUPABASE_SERVICE_ROLE_KEY,
            },
            timeout=10,
        )
    else:
        execute("DELETE FROM auth.users WHERE id = %s", (auth_user_id,))


@accounts_bp.get("")
@require_super_admin
def list_admin_accounts():
    rows = fetch_all(
        """
        SELECT id, auth_user_id, email, full_name, role, is_active,
               last_login_at, created_at, updated_at
        FROM public.admins
        ORDER BY created_at DESC
        """
    )
    return jsonify(
        {
            "accounts": [
                {
                    **row,
                    "id": str(row["id"]),
                    "auth_user_id": str(row["auth_user_id"]),
                    "last_login_at": row["last_login_at"].isoformat() if row["last_login_at"] else None,
                    "created_at": row["created_at"].isoformat() if row["created_at"] else None,
                    "updated_at": row["updated_at"].isoformat() if row["updated_at"] else None,
                }
                for row in rows
            ]
        }
    )


@accounts_bp.post("")
@require_super_admin
def create_admin_account():
    body = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip().lower()
    full_name = (body.get("full_name") or "").strip()
    password = body.get("password") or ""
    role = (body.get("role") or "admin").strip()

    if not email or "@" not in email:
        return jsonify({"error": "Valid email address is required."}), 400
    if not full_name:
        return jsonify({"error": "Full name is required."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters."}), 400
    if role not in ("admin", "super_admin"):
        return jsonify({"error": "Role must be 'admin' or 'super_admin'."}), 400

    existing = fetch_one("SELECT id FROM public.admins WHERE LOWER(email) = %s", (email,))
    if existing:
        return jsonify({"error": "An administrator with this email already exists."}), 409

    # Check if auth.users already exists for this email
    auth_row = fetch_one("SELECT id FROM auth.users WHERE LOWER(email) = %s", (email,))
    if auth_row:
        auth_user_id = str(auth_row["id"])
    else:
        try:
            auth_user_id = _create_supabase_auth_user(email, password, full_name)
        except RuntimeError as err:
            return jsonify({"error": str(err)}), 400

    created = fetch_one(
        """
        INSERT INTO public.admins (auth_user_id, email, full_name, role, is_active, created_by)
        VALUES (%s, %s, %s, %s, TRUE, %s)
        RETURNING id, auth_user_id, email, full_name, role, is_active, created_at
        """,
        (auth_user_id, email, full_name, role, g.current_admin["id"]),
    )

    log_admin_action(
        action="CREATE_ADMIN_ACCOUNT",
        entity_type="admin",
        entity_id=str(created["id"]),
        details={"email": email, "role": role},
    )

    return (
        jsonify(
            {
                "account": {
                    **created,
                    "id": str(created["id"]),
                    "auth_user_id": str(created["auth_user_id"]),
                    "created_at": created["created_at"].isoformat() if created["created_at"] else None,
                }
            }
        ),
        201,
    )


@accounts_bp.patch("/<account_id>")
@require_super_admin
def update_admin_account(account_id: str):
    existing = fetch_one("SELECT * FROM public.admins WHERE id = %s", (account_id,))
    if not existing:
        return jsonify({"error": "Administrator account not found."}), 404

    body = request.get_json(silent=True) or {}
    role = body.get("role")
    is_active = body.get("is_active")
    full_name = body.get("full_name")

    if role is not None and role not in ("admin", "super_admin"):
        return jsonify({"error": "Invalid role."}), 400

    # Prevent Super Admin from accidentally locking themselves out or self-modifying role
    if str(existing["id"]) == str(g.current_admin["id"]):
        if is_active is False:
            return jsonify({"error": "You cannot deactivate your own active Super Admin account."}), 400
        if role and role != existing["role"]:
            return jsonify({"error": "You cannot change your own role."}), 400

    updated = fetch_one(
        """
        UPDATE public.admins
        SET role = COALESCE(%s, role),
            is_active = COALESCE(%s, is_active),
            full_name = COALESCE(%s, full_name)
        WHERE id = %s
        RETURNING id, auth_user_id, email, full_name, role, is_active, last_login_at, created_at, updated_at
        """,
        (
            role,
            is_active,
            full_name.strip() if isinstance(full_name, str) and full_name.strip() else None,
            account_id,
        ),
    )

    if existing.get("auth_user_id"):
        invalidate_auth_cache(auth_user_id=str(existing["auth_user_id"]))

    log_admin_action(
        action="UPDATE_ADMIN_ACCOUNT",
        entity_type="admin",
        entity_id=str(account_id),
        details={
            "email": existing["email"],
            "role": updated["role"],
            "is_active": updated["is_active"],
        },
    )

    return jsonify(
        {
            "account": {
                **updated,
                "id": str(updated["id"]),
                "auth_user_id": str(updated["auth_user_id"]),
                "last_login_at": updated["last_login_at"].isoformat() if updated["last_login_at"] else None,
                "created_at": updated["created_at"].isoformat() if updated["created_at"] else None,
                "updated_at": updated["updated_at"].isoformat() if updated["updated_at"] else None,
            }
        }
    )


@accounts_bp.delete("/<account_id>")
@require_super_admin
def delete_admin_account(account_id: str):
    existing = fetch_one("SELECT * FROM public.admins WHERE id = %s", (account_id,))
    if not existing:
        return jsonify({"error": "Administrator account not found."}), 404

    if str(existing["id"]) == str(g.current_admin["id"]):
        return jsonify({"error": "You cannot delete your own active Super Admin account."}), 400

    execute("DELETE FROM public.admins WHERE id = %s", (account_id,))
    if existing.get("auth_user_id"):
        invalidate_auth_cache(auth_user_id=str(existing["auth_user_id"]))
        try:
            _delete_supabase_auth_user(str(existing["auth_user_id"]))
        except Exception:
            pass

    log_admin_action(
        action="DELETE_ADMIN_ACCOUNT",
        entity_type="admin",
        entity_id=str(account_id),
        details={"email": existing["email"], "role": existing["role"]},
    )
    return jsonify({"success": True})
