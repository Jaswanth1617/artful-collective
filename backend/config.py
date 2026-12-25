import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")


class Config:
    DATABASE_URL = os.getenv("DATABASE_URL", "")
    SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL", "")
    SUPABASE_PUBLISHABLE_KEY = (
        os.getenv("SUPABASE_PUBLISHABLE_KEY")
        or os.getenv("VITE_SUPABASE_PUBLISHABLE_KEY", "")
    )
    SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    FLASK_SECRET_KEY = os.getenv("FLASK_SECRET_KEY") or os.getenv(
        "ADMIN_SIGNING_SECRET", "artful-dev-signing-secret-change-in-prod"
    )
    FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))
    CORS_ORIGINS = os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5000"
    ).split(",")

    # Modular storage settings (ready for Cloudflare R2 migration)
    STORAGE_PROVIDER = os.getenv("STORAGE_PROVIDER", "supabase")
    SUPABASE_STORAGE_BUCKET = os.getenv("SUPABASE_STORAGE_BUCKET", "event-media")

    # Future Cloudflare R2 configuration
    R2_ACCOUNT_ID = os.getenv("R2_ACCOUNT_ID", "")
    R2_BUCKET = os.getenv("R2_BUCKET", "")
    R2_ACCESS_KEY_ID = os.getenv("R2_ACCESS_KEY_ID", "")
    R2_SECRET_ACCESS_KEY = os.getenv("R2_SECRET_ACCESS_KEY", "")
    R2_PUBLIC_BASE_URL = os.getenv("R2_PUBLIC_BASE_URL", "")

    MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB
    ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
