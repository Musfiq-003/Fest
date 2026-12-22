import mimetypes
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse
from django.urls import include, path, re_path
from django.views.static import serve


def spa_fallback(request, path_tail=""):
    dist_dir = Path(settings.FRONTEND_DIST_DIR)
    if path_tail:
        candidate = (dist_dir / path_tail).resolve()
        if str(candidate).startswith(str(dist_dir.resolve())) and candidate.is_file():
            ctype, _ = mimetypes.guess_type(str(candidate))
            return FileResponse(open(candidate, "rb"), content_type=ctype or "application/octet-stream")
    index_file = dist_dir / "index.html"
    if index_file.is_file():
        return HttpResponse(index_file.read_text(encoding="utf-8"), content_type="text/html; charset=utf-8")
    return HttpResponse(
        "<h1>Fest 2027 API Server</h1><p>React frontend dev server runs on http://127.0.0.1:5173 or build frontend/dist first.</p>",
        content_type="text/html; charset=utf-8",
        status=200,
    )


urlpatterns = [
    path("api/", include("fest.urls")),
    re_path(r"^static/uploads/(?P<path>.*)$", serve, {"document_root": str(settings.UPLOAD_DIR)}),
    re_path(r"^static/(?P<path>.*)$", serve, {"document_root": str(settings.BASE_DIR / "static")}),
    re_path(r"^(?!api/|static/)(?P<path_tail>.*)$", spa_fallback),
]
