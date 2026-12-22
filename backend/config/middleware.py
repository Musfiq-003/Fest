import os
from django.http import HttpResponse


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
