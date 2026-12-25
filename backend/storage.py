from abc import ABC, abstractmethod
from io import BytesIO
from pathlib import Path
import re
import uuid
from PIL import Image, UnidentifiedImageError
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
import requests
from backend.config import Config

PIL_FORMAT_TO_MIME = {
    "JPEG": ("image/jpeg", ".jpg"),
    "PNG": ("image/png", ".png"),
    "WEBP": ("image/webp", ".webp"),
    "GIF": ("image/gif", ".gif"),
}


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "image").name
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "-", base).strip("-.")
    return cleaned[:80] or "image"


def validate_image_upload(file_storage):
    if not file_storage or not file_storage.filename:
        raise ValueError("No image file provided.")

    ext = Path(file_storage.filename).suffix.lower()
    if ext not in Config.ALLOWED_IMAGE_EXTS:
        raise ValueError("Unsupported file extension. Allowed: JPG, PNG, WEBP, GIF.")

    declared_mime = (file_storage.mimetype or "").lower()
    if declared_mime and declared_mime not in Config.ALLOWED_IMAGE_MIMES:
        raise ValueError("Unsupported MIME type. Allowed: JPEG, PNG, WEBP, GIF.")

    raw_bytes = file_storage.read()
    size_bytes = len(raw_bytes)
    if size_bytes == 0:
        raise ValueError("Uploaded file is empty.")
    if size_bytes > Config.MAX_IMAGE_BYTES:
        raise ValueError("Image exceeds maximum allowed size of 10 MB.")

    try:
        with Image.open(BytesIO(raw_bytes)) as img:
            img.verify()
            fmt = img.format
    except (UnidentifiedImageError, Exception) as exc:
        raise ValueError("Invalid or corrupted image file.") from exc

    if fmt not in PIL_FORMAT_TO_MIME:
        raise ValueError("Unsupported image format. Allowed: JPEG, PNG, WEBP, GIF.")

    mime_type, canonical_ext = PIL_FORMAT_TO_MIME[fmt]
    safe_stem = sanitize_filename(Path(file_storage.filename).stem)
    unique_name = f"{safe_stem}-{uuid.uuid4().hex[:10]}{canonical_ext}"

    return {
        "bytes": raw_bytes,
        "size_bytes": size_bytes,
        "mime_type": mime_type,
        "file_name": unique_name,
    }


def _signed_proxy_serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(Config.FLASK_SECRET_KEY, salt="artful-media-access")


def create_media_proxy_token(storage_path: str, bucket_name: str, mime_type: str) -> str:
    return _signed_proxy_serializer().dumps(
        {"path": storage_path, "bucket": bucket_name, "mime": mime_type}
    )


def verify_media_proxy_token(token: str, max_age: int = 3600) -> dict:
    try:
        return _signed_proxy_serializer().loads(token, max_age=max_age)
    except (BadSignature, SignatureExpired) as exc:
        raise ValueError("Signed media token is invalid or expired.") from exc


class StorageBackend(ABC):
    provider_name = "base"

    @abstractmethod
    def upload(self, raw_bytes: bytes, storage_path: str, mime_type: str, access_token: str = None) -> dict:
        raise NotImplementedError

    @abstractmethod
    def delete(self, storage_path: str, access_token: str = None) -> None:
        raise NotImplementedError

    @abstractmethod
    def get_signed_url(
        self,
        storage_path: str,
        mime_type: str = "image/jpeg",
        expires_in: int = 3600,
        access_token: str = None,
    ) -> str:
        raise NotImplementedError

    @abstractmethod
    def download_bytes(self, storage_path: str, access_token: str = None) -> bytes:
        raise NotImplementedError


class SupabaseStorageBackend(StorageBackend):
    provider_name = "supabase"

    def __init__(self):
        self.base_url = Config.SUPABASE_URL.rstrip("/")
        self.bucket = Config.SUPABASE_STORAGE_BUCKET
        self.publishable_key = Config.SUPABASE_PUBLISHABLE_KEY
        self.service_key = Config.SUPABASE_SERVICE_ROLE_KEY

    def _headers(self, access_token: str = None, content_type: str = None) -> dict:
        bearer = self.service_key or access_token
        if not bearer:
            raise RuntimeError("No Supabase storage credential or user access token available.")
        headers = {
            "Authorization": f"Bearer {bearer}",
            "apikey": self.service_key or self.publishable_key,
        }
        if content_type:
            headers["Content-Type"] = content_type
        return headers

    def upload(self, raw_bytes: bytes, storage_path: str, mime_type: str, access_token: str = None) -> dict:
        url = f"{self.base_url}/storage/v1/object/{self.bucket}/{storage_path}"
        headers = self._headers(access_token=access_token, content_type=mime_type)
        headers["x-upsert"] = "true"
        res = requests.post(url, headers=headers, data=raw_bytes, timeout=25)
        if res.status_code not in (200, 201):
            raise RuntimeError(f"Supabase Storage upload failed ({res.status_code}): {res.text}")
        return {
            "storage_provider": self.provider_name,
            "bucket_name": self.bucket,
            "storage_path": storage_path,
        }

    def delete(self, storage_path: str, access_token: str = None) -> None:
        url = f"{self.base_url}/storage/v1/object/{self.bucket}/{storage_path}"
        headers = self._headers(access_token=access_token)
        res = requests.delete(url, headers=headers, timeout=15)
        if res.status_code not in (200, 204, 404):
            raise RuntimeError(f"Supabase Storage delete failed ({res.status_code}): {res.text}")

    def get_signed_url(
        self,
        storage_path: str,
        mime_type: str = "image/jpeg",
        expires_in: int = 3600,
        access_token: str = None,
    ) -> str:
        bearer = self.service_key or access_token
        if bearer:
            url = f"{self.base_url}/storage/v1/object/sign/{self.bucket}/{storage_path}"
            headers = self._headers(access_token=access_token, content_type="application/json")
            res = requests.post(url, headers=headers, json={"expiresIn": expires_in}, timeout=10)
            if res.status_code == 200:
                signed_rel = res.json().get("signedURL") or res.json().get("signedUrl")
                if signed_rel:
                    if signed_rel.startswith("http"):
                        return signed_rel
                    return f"{self.base_url}/storage/v1{signed_rel}"

        # Fallback for public published-event rendering when service-role key is not yet in .env
        token = create_media_proxy_token(storage_path, self.bucket, mime_type)
        return f"/api/storage/signed/{token}"

    def download_bytes(self, storage_path: str, access_token: str = None) -> bytes:
        bearer = self.service_key or access_token
        if bearer:
            url = f"{self.base_url}/storage/v1/object/{self.bucket}/{storage_path}"
            headers = self._headers(access_token=access_token)
        else:
            url = f"{self.base_url}/storage/v1/object/authenticated/{self.bucket}/{storage_path}"
            headers = {"apikey": self.publishable_key}
        res = requests.get(url, headers=headers, timeout=20)
        if res.status_code != 200:
            raise RuntimeError(f"Supabase Storage download failed ({res.status_code}): {res.text}")
        return res.content


class CloudflareR2StorageBackend(StorageBackend):
    """Modular adapter stub for future Cloudflare R2 integration via S3-compatible API."""

    provider_name = "r2"

    def upload(self, raw_bytes: bytes, storage_path: str, mime_type: str, access_token: str = None) -> dict:
        raise NotImplementedError("Cloudflare R2 provider requires boto3 and R2_* env variables.")

    def delete(self, storage_path: str, access_token: str = None) -> None:
        raise NotImplementedError("Cloudflare R2 provider requires boto3 and R2_* env variables.")

    def get_signed_url(
        self,
        storage_path: str,
        mime_type: str = "image/jpeg",
        expires_in: int = 3600,
        access_token: str = None,
    ) -> str:
        raise NotImplementedError("Cloudflare R2 provider requires boto3 and R2_* env variables.")

    def download_bytes(self, storage_path: str, access_token: str = None) -> bytes:
        raise NotImplementedError("Cloudflare R2 provider requires boto3 and R2_* env variables.")


def get_storage_backend(provider: str = None) -> StorageBackend:
    chosen = (provider or Config.STORAGE_PROVIDER or "supabase").lower()
    if chosen == "r2":
        return CloudflareR2StorageBackend()
    return SupabaseStorageBackend()
