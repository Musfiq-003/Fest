import os
import threading
from django.core.management import call_command
from django.db import connection
from django.http import HttpResponse

_db_init_lock = threading.Lock()
_db_initialized = False


class EnsureVercelDbMiddleware:
    """Initialize and seed ephemeral /tmp SQLite on Vercel cold starts if needed."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        global _db_initialized
        if os.environ.get("VERCEL") and not _db_initialized and request.path.startswith("/api/"):
            with _db_init_lock:
                if not _db_initialized:
                    if connection.vendor == "sqlite" and "contests" not in connection.introspection.table_names():
                        call_command("migrate", verbosity=0, interactive=False)
                        from fest.seed import seed_database

                        seed_database()
                    _db_initialized = True
        return self.get_response(request)


class SimpleCorsMiddleware:
    """Allow local Vite dev server and configured frontend origins."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        origin = request.headers.get("Origin", "")
        if request.method == "OPTIONS":
            response = HttpResponse(status=204)
        else:
            response = self.get_response(request)

        allowed = {"http://127.0.0.1:5173", "http://localhost:5173"}
        frontend_url = os.environ.get("FRONTEND_URL", "").rstrip("/")
        if frontend_url:
            allowed.add(frontend_url)
        vercel_url = os.environ.get("VERCEL_URL", "").strip()
        if vercel_url:
            allowed.add(f"https://{vercel_url}")

        if origin in allowed:
            response["Access-Control-Allow-Origin"] = origin
            response["Access-Control-Allow-Credentials"] = "true"
            response["Access-Control-Allow-Headers"] = "Content-Type, X-CSRFToken"
            response["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
        return response
