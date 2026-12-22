import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any, Dict, Optional

from django.conf import settings
from django.http import HttpRequest, HttpResponse

SESSION_COOKIE = "fest_session"
SESSION_MAX_AGE = 60 * 60 * 24 * 7  # 7 days


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        alg, salt, hex_hash = stored_hash.split("$", 2)
        if alg != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), hex_hash)
    except Exception:
        return False


def create_session_token(payload: Dict[str, Any]) -> str:
    data = dict(payload)
    data["exp"] = int(time.time()) + SESSION_MAX_AGE
    raw = json.dumps(data, separators=(",", ":"), sort_keys=True).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii")
    sig = hmac.new(settings.SECRET_KEY.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def decode_session_token(token: Optional[str]) -> Optional[Dict[str, Any]]:
    if not token or "." not in token:
        return None
    try:
        b64, sig = token.rsplit(".", 1)
        expected = hmac.new(settings.SECRET_KEY.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        raw = base64.urlsafe_b64decode(b64.encode("ascii"))
        data = json.loads(raw.decode("utf-8"))
        if int(data.get("exp", 0)) < int(time.time()):
            return None
        return data
    except Exception:
        return None


def get_session_user(request: HttpRequest) -> Optional[Dict[str, Any]]:
    token = request.COOKIES.get(SESSION_COOKIE)
    return decode_session_token(token)


def require_manager(request: HttpRequest) -> Optional[Dict[str, Any]]:
    user = get_session_user(request)
    if not user or user.get("role") not in ("manager", "teachers"):
        return None
    return user


def set_session_cookie(response: HttpResponse, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=SESSION_MAX_AGE,
        httponly=True,
        samesite="Lax",
        path="/",
    )


def save_uploaded_file(uploaded_file, prefix: str = "") -> str:
    upload_dir = str(settings.UPLOAD_DIR)
    os.makedirs(upload_dir, exist_ok=True)
    ext = os.path.splitext(uploaded_file.name or "")[1].lower()
    if ext not in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".pdf"}:
        ext = ".png"
    safe_name = f"{prefix}{secrets.token_hex(8)}{ext}"
    dest = os.path.join(upload_dir, safe_name)
    with open(dest, "wb+") as fp:
        for chunk in uploaded_file.chunks():
            fp.write(chunk)
    return f"/static/uploads/{safe_name}"
