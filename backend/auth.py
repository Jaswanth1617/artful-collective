from functools import wraps
import json
from flask import g, jsonify, request
import jwt
from jwt import PyJWKClient
import requests
from backend.config import Config
from backend.db import execute, fetch_one

_jwks_client = None


def _get_jwks_client() -> PyJWKClient:
    global _jwks_client
    if _jwks_client is None:
        jwks_url = f"{Config.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"
        _jwks_client = PyJWKClient(jwks_url, cache_keys=True)
    return _jwks_client


def verify_supabase_token(token: str) -> dict:
    if not token or not Config.SUPABASE_URL:
        raise ValueError("Missing token or Supabase configuration.")

    # 1. Cryptographically verify JWT signature & claims using Supabase JWKS
    try:
        signing_key = _get_jwks_client().get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            options={"require": ["exp", "sub"]},
        )
    except Exception as exc:
        raise ValueError(f"Invalid access token: {exc}") from exc

    # 2. Verify active session with Supabase Auth so revoked/logged-out tokens are rejected
    try:
        res = requests.get(
            f"{Config.SUPABASE_URL.rstrip('/')}/auth/v1/user",
            headers={
                "Authorization": f"Bearer {token}",
                "apikey": Config.SUPABASE_PUBLISHABLE_KEY,
            },
            timeout=6,
        )
        if res.status_code != 200:
            raise ValueError("Session expired or revoked.")
        user_data = res.json()
        if user_data.get("id") != claims.get("sub"):
            raise ValueError("Token subject mismatch.")
    except requests.RequestException as exc:
        raise ValueError(f"Unable to verify session with Supabase Auth: {exc}") from exc

    return claims


def get_client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or ""


def log_admin_action(
    action: str,
    entity_type: str,
    entity_id: str = None,
    details: dict = None,
    admin: dict = None,
):
    actor = admin or getattr(g, "current_admin", None) or {}
    try:
        execute(
            """
            INSERT INTO public.admin_activity_logs (
                admin_id, admin_email, admin_role, action, entity_type, entity_id,
                details, ip_address, user_agent
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s::jsonb, %s, %s)
            """,
            (
                actor.get("id"),
                actor.get("email"),
                actor.get("role"),
                action,
                entity_type,
                str(entity_id) if entity_id is not None else None,
                json.dumps(details or {}),
                get_client_ip(),
                (request.headers.get("User-Agent") or "")[:300],
            ),
        )
    except Exception:
        # Audit logging should never crash a valid read, though writes still log when healthy
        pass


def require_admin(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication required."}), 401

        token = auth_header[7:].strip()
        try:
            claims = verify_supabase_token(token)
        except ValueError as err:
            return jsonify({"error": str(err)}), 401

        admin = fetch_one(
            """
            SELECT id, auth_user_id, email, full_name, role, is_active, last_login_at, created_at
            FROM public.admins
            WHERE auth_user_id = %s
            """,
            (claims["sub"],),
        )

        if not admin or not admin.get("is_active"):
            return jsonify({"error": "Forbidden: administrator access is required."}), 403

        if admin.get("role") not in ("super_admin", "admin"):
            return jsonify({"error": "Forbidden: invalid administrator role."}), 403

        g.current_admin = admin
        g.access_token = token
        g.auth_claims = claims
        return fn(*args, **kwargs)

    return wrapper


def require_super_admin(fn):
    @wraps(fn)
    @require_admin
    def wrapper(*args, **kwargs):
        if g.current_admin.get("role") != "super_admin":
            return jsonify({"error": "Forbidden: Super Admin privileges required."}), 403
        return fn(*args, **kwargs)

    return wrapper
