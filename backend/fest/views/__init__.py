import json
from typing import Any, Dict


def parse_payload(request) -> Dict[str, Any]:
    """Parse JSON request body or fallback to request.POST."""
    ctype = request.content_type or ""
    if "application/json" in ctype:
        try:
            raw = request.body.decode("utf-8") if request.body else "{}"
            data = json.loads(raw)
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}
    data: Dict[str, Any] = {}
    for k in request.POST:
        vals = request.POST.getlist(k)
        data[k] = vals if len(vals) > 1 else (vals[0] if vals else "")
    return data
