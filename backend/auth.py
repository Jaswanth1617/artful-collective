from functools import wraps
import hashlib
import json
import threading
import time
from flask import g, jsonify, request
import jwt
from jwt import PyJWKClient
import requests
from requests.adapters import HTTPAdapter
from backend.config import Config
from backend.db import execute, fetch_one

_jwks_client = None
_http_session = None
_cache_lock = threading.Lock()
_TOKEN_SESSION_CACHE = {}  # sha256(token) -> (expires_at, claims)
_ADMIN_ROW_CACHE = {}  # str(auth_user_id) -> (expires_at, admin_dict)

_SESSION_CACHE_TTL_SEC = 30
_ADMIN_CACHE_TTL_SEC = 10


def _get_http_session() -> requests.Session:
    global _http_session
    if _http_session is None:
        session = requests.Session()
        adapter = HTTPAdapter(pool_connections=10, pool_maxsize=20)
        session.mount("https://", adapter)
        session.mount("http://", adapter)
        _http_session = session
    return _http_session


def _get_jwks_client() -> PyJWKClient:
    global _jwks_client
    if _jwks_client is None:
        jwks_url = f"{Config.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"
        _jwks_client = PyJWKClient(jwks_url, cache_keys=True)
    return _jwks_client


def _token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def invalidate_auth_cache(auth_user_id: str = None, token: str = None) -> None:
    """Immediately evict cached token/admin entries on logout, deactivation, or deletion."""
    with _cache_lock:
        if token:
            _TOKEN_SESSION_CACHE.pop(_token_digest(token), None)
        if auth_user_id:
            uid = str(auth_user_id)
            _ADMIN_ROW_CACHE.pop(uid, None)
            stale_tokens = [
                k for k, (_, cached_claims) in _TOKEN_SESSION_CACHE.items()
                if cached_claims.get("sub") == uid
            ]
            for k in stale_tokens:
                _TOKEN_SESSION_CACHE.pop(k, None)
        if not auth_user_id and not token:
            _TOKEN_SESSION_CACHE.clear()
            _ADMIN_ROW_CACHE.clear()


def verify_supabase_token(token: str, allow_cached: bool = True) -> dict:
    if not token or not Config.SUPABASE_URL:
        raise ValueError("Missing token or Supabase configuration.")

    # 1. Cryptographically verify JWT signature & expiration locally via cached JWKS
    try:
        signing_key = _get_jwks_client().get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            leeway=120,
            options={"require": ["exp", "sub"], "verify_iat": False},
        )
    except Exception as exc:
        raise ValueError(f"Invalid access token: {exc}") from exc

    now = time.time()
    digest = _token_digest(token)
    if allow_cached:
        with _cache_lock:
            cached = _TOKEN_SESSION_CACHE.get(digest)
            if cached and cached[0] > now:
                return claims

    # 2. Verify active session with Supabase Auth using keep-alive HTTP pool
    try:
        res = _get_http_session().get(
            f"{Config.SUPABASE_URL.rstrip('/')}/auth/v1/user",
            headers={
                "Authorization": f"Bearer {token}",
                "apikey": Config.SUPABASE_PUBLISHABLE_KEY,
            },
            timeout=6,
        )
        if res.status_code != 200:
            invalidate_auth_cache(token=token)
            raise ValueError("Session expired or revoked.")
        user_data = res.json()
        if user_data.get("id") != claims.get("sub"):
            raise ValueError("Token subject mismatch.")
    except requests.RequestException as exc:
        raise ValueError(f"Unable to verify session with Supabase Auth: {exc}") from exc

    token_exp = float(claims.get("exp") or (now + _SESSION_CACHE_TTL_SEC))
    ttl_until = min(now + _SESSION_CACHE_TTL_SEC, token_exp)
    with _cache_lock:
        _TOKEN_SESSION_CACHE[digest] = (ttl_until, claims)

    return claims


def _load_admin_record(auth_user_id: str, allow_cached: bool = True):
    uid = str(auth_user_id)
    now = time.time()
    if allow_cached:
        with _cache_lock:
            cached = _ADMIN_ROW_CACHE.get(uid)
            if cached and cached[0] > now:
                return cached[1]

    admin = fetch_one(
        """
        SELECT id, auth_user_id, email, full_name, role, is_active, last_login_at, created_at
        FROM public.admins
        WHERE auth_user_id = %s
        """,
        (uid,),
    )
    if admin:
        with _cache_lock:
            _ADMIN_ROW_CACHE[uid] = (now + _ADMIN_CACHE_TTL_SEC, admin)
    else:
        invalidate_auth_cache(auth_user_id=uid)
    return admin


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
        pass


def require_admin(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication required."}), 401

        token = auth_header[7:].strip()
        try:
            claims = verify_supabase_token(token, allow_cached=True)
        except ValueError as err:
            return jsonify({"error": str(err)}), 401

        admin = _load_admin_record(claims["sub"], allow_cached=True)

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
