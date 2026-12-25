"""
Bootstrap or verify a Super Admin account in Supabase Auth and public.admins.
Usage:
  python -m backend.seed_admin --email admin@artfulcollective.in --name "Super Admin" --password "<password>"
Or via env vars:
  INITIAL_SUPER_ADMIN_EMAIL / INITIAL_SUPER_ADMIN_PASSWORD / INITIAL_SUPER_ADMIN_NAME
"""
import argparse
import os
from backend.config import Config
from backend.db import fetch_one
from backend.routes.accounts import _create_supabase_auth_user


def ensure_super_admin(email: str, password: str, full_name: str) -> dict:
    email = email.strip().lower()
    existing_admin = fetch_one("SELECT * FROM public.admins WHERE LOWER(email) = %s", (email,))
    if existing_admin:
        if existing_admin["role"] != "super_admin" or not existing_admin["is_active"]:
            updated = fetch_one(
                "UPDATE public.admins SET role = 'super_admin', is_active = TRUE WHERE id = %s RETURNING *",
                (existing_admin["id"],),
            )
            return updated
        return existing_admin

    auth_user = fetch_one("SELECT id FROM auth.users WHERE LOWER(email) = %s", (email,))
    if auth_user:
        auth_user_id = str(auth_user["id"])
    else:
        auth_user_id = _create_supabase_auth_user(email, password, full_name)

    created = fetch_one(
        """
        INSERT INTO public.admins (auth_user_id, email, full_name, role, is_active)
        VALUES (%s, %s, %s, 'super_admin', TRUE)
        RETURNING *
        """,
        (auth_user_id, email, full_name),
    )
    return created


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed initial ARTful Super Admin")
    parser.add_argument(
        "--email",
        default=os.getenv("INITIAL_SUPER_ADMIN_EMAIL", "admin@artfulcollective.in"),
    )
    parser.add_argument(
        "--password",
        default=os.getenv("INITIAL_SUPER_ADMIN_PASSWORD", "ArtfulAdmin@2026"),
    )
    parser.add_argument(
        "--name",
        default=os.getenv("INITIAL_SUPER_ADMIN_NAME", "ARTful Super Admin"),
    )
    args = parser.parse_args()
    admin = ensure_super_admin(args.email, args.password, args.name)
    print(f"Super Admin ready: {admin['email']} (role={admin['role']}, active={admin['is_active']})")
