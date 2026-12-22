import json
import re
import secrets
import string
from datetime import datetime
from typing import Any, Dict, List

from django.db.models import Case, Count, IntegerField, Q, Sum, When

from .models import (
    Contest,
    PaymentInfo,
    PaymentInfoContest,
    Registration,
    SiteSetting,
    Sponsor,
    SponsorSection,
)

CATEGORY_LABELS = {
    "hackathon": "Hackathon",
    "lfr": "Line Following Robot (LFR)",
    "datathon": "Datathon",
    "project": "Project Showcasing",
    "poster": "Poster Presentation",
    "cp": "Programming Contest",
    "circuit": "Circuit Solving",
    "it_quiz": "IT Quiz Championship",
    "math_olympiad": "Math Olympiad",
    "ctf": "CTF",
}

BENTO_SPANS = [
    "md:col-span-8",
    "md:col-span-4",
    "md:col-span-6",
    "md:col-span-6",
    "md:col-span-4",
    "md:col-span-4",
    "md:col-span-4",
    "md:col-span-4",
    "md:col-span-4",
    "md:col-span-4",
]


def format_deadline_display(iso_str: str) -> str:
    if not iso_str:
        return ""
    try:
        clean = iso_str.replace("Z", "+00:00")
        dt = datetime.fromisoformat(clean)
        return dt.strftime("%b %d, %Y · %I:%M %p")
    except Exception:
        return iso_str


def format_dt_display(dt_str: str) -> str:
    if not dt_str:
        return ""
    try:
        clean = dt_str.replace("T", " ").split("+")[0].split(".")[0]
        dt = datetime.strptime(clean, "%Y-%m-%d %H:%M:%S")
        return dt.strftime("%b %d, %Y · %I:%M %p")
    except Exception:
        try:
            dt = datetime.fromisoformat(dt_str)
            return dt.strftime("%b %d, %Y · %I:%M %p")
        except Exception:
            return dt_str


def team_label(min_sz: int, max_sz: int) -> str:
    if min_sz == max_sz:
        return "1 Member" if max_sz == 1 else f"{max_sz} Members"
    return f"{min_sz}–{max_sz} Members"


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or f"segment-{secrets.token_hex(3)}"


def generate_tracking_code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    for _ in range(50):
        suffix = "".join(secrets.choice(alphabet) for _ in range(6))
        code = f"dmipn-{suffix}"
        if not Registration.objects.filter(tracking_code=code).exists():
            return code
    return f"dmipn-{secrets.token_hex(3).upper()}"


def enrich_contest(contest_obj: Contest, extra: Dict[str, Any] = None) -> Dict[str, Any]:
    d = {
        "id": contest_obj.id,
        "slug": contest_obj.slug,
        "category": contest_obj.category,
        "title": contest_obj.title,
        "badge_label": contest_obj.badge_label,
        "tagline": contest_obj.tagline,
        "description": contest_obj.description,
        "rules_book_url": contest_obj.rules_book_url,
        "eligibility": contest_obj.eligibility,
        "team_size_min": contest_obj.team_size_min,
        "team_size_max": contest_obj.team_size_max,
        "registration_fee": contest_obj.registration_fee,
        "fee_display": contest_obj.fee_display,
        "prize_pool": contest_obj.prize_pool,
        "max_slots": contest_obj.max_slots,
        "registration_deadline": contest_obj.registration_deadline,
        "venue": contest_obj.venue,
        "event_date": contest_obj.event_date,
        "is_registration_open": contest_obj.is_registration_open,
        "is_tshirt": contest_obj.is_tshirt,
        "fixed_university": contest_obj.fixed_university,
        "is_hackathon": contest_obj.is_hackathon,
        "skip_payment": contest_obj.skip_payment,
        "is_fixed": contest_obj.is_fixed,
        "is_featured": contest_obj.is_featured,
        "is_active": contest_obj.is_active,
        "sort_order": contest_obj.sort_order,
    }
    if extra:
        d.update(extra)
    d["team_label"] = team_label(d["team_size_min"], d["team_size_max"])
    d["deadline_display"] = format_deadline_display(d["registration_deadline"])
    d["badge"] = d["badge_label"] or d["title"]
    dl = d["registration_deadline"] or ""
    d["deadline_local"] = dl[:16] if len(dl) >= 16 else dl
    return d


def get_contests_with_counts(active_only: bool = True) -> List[Dict[str, Any]]:
    qs = Contest.objects.all()
    if active_only:
        qs = qs.filter(is_active=1)
    qs = qs.annotate(
        total_registrations=Count("registrations"),
        verified_count=Sum(
            Case(When(registrations__status="verified", then=1), default=0, output_field=IntegerField())
        ),
        pending_count=Sum(
            Case(
                When(Q(registrations__status="pending") | Q(registrations__status="payment_checking"), then=1),
                default=0,
                output_field=IntegerField(),
            )
        ),
    ).order_by("sort_order", "id")

    result = []
    for idx, c in enumerate(qs):
        item = enrich_contest(
            c,
            {
                "total_registrations": c.total_registrations or 0,
                "verified_count": c.verified_count or 0,
                "pending_count": c.pending_count or 0,
                "bento_span": BENTO_SPANS[idx] if idx < len(BENTO_SPANS) else "md:col-span-4",
            },
        )
        result.append(item)
    return result


def get_contest_configs() -> Dict[str, Any]:
    contests = get_contests_with_counts(active_only=True)
    pis = {
        p.id: {"method": p.method, "number": p.number, "description": p.description}
        for p in PaymentInfo.objects.filter(is_active=1).order_by("id")
    }
    pi_by_contest: Dict[int, List[Dict[str, str]]] = {}
    for lk in PaymentInfoContest.objects.all():
        if lk.payment_info_id in pis:
            pi_by_contest.setdefault(lk.contest_id, []).append(pis[lk.payment_info_id])

    configs: Dict[str, Any] = {}
    for c in contests:
        is_free = bool(c["skip_payment"] or (c["registration_fee"] == 0 and not c["is_hackathon"]))
        configs[str(c["id"])] = {
            "title": c["title"],
            "slug": c["slug"],
            "min": c["team_size_min"],
            "max": c["team_size_max"],
            "fee": c["registration_fee"],
            "max_slots": c["max_slots"],
            "registered_count": c["total_registrations"],
            "team_label": c["team_label"],
            "is_open": bool(c["is_registration_open"]),
            "is_tshirt": bool(c["is_tshirt"]),
            "fixed_university": bool(c["fixed_university"]),
            "is_hackathon": bool(c["is_hackathon"]),
            "skip_payment": bool(c["skip_payment"]),
            "payment_infos": [] if is_free else pi_by_contest.get(c["id"], []),
        }
    return configs


def get_footer_segments() -> List[List[Dict[str, Any]]]:
    contests = get_contests_with_counts(active_only=True)
    short_names = {
        "lfr": "LFR",
        "ctf": "CTF",
        "cp": "CP Contest",
        "project": "Project Show",
        "poster": "Poster Pres.",
        "it_quiz": "IT Quiz",
    }
    items = [
        {
            "slug": c["slug"],
            "title": c["title"],
            "short_title": short_names.get(c["category"], c["title"]),
        }
        for c in contests
    ]
    mid = (len(items) + 1) // 2
    return [items[:mid], items[mid:]]


def get_footer_sponsors() -> List[Dict[str, Any]]:
    sections = SponsorSection.objects.filter(is_active=1).order_by("sort_order", "id")
    priority = {
        "organised by": (0, "Organized By"),
        "organized by": (0, "Organized By"),
        "coordinated by": (1, "Coordinated By"),
        "tech partner": (2, "Tech Partner"),
    }
    groups = []
    for sec in sections:
        key = sec.title.strip().lower()
        if key not in priority:
            continue
        order_idx, label = priority[key]
        items = list(
            Sponsor.objects.filter(section=sec, is_active=1)
            .exclude(logo="")
            .order_by("sort_order", "id")
            .values("id", "name", "website", "logo")
        )
        if items:
            groups.append({"title": label, "order": order_idx, "items": items})
    groups.sort(key=lambda g: g["order"])
    return groups


def get_site_setting(key: str, default: str = "") -> str:
    row = SiteSetting.objects.filter(key=key).first()
    return row.value if row else default


def set_site_setting(key: str, value: str) -> None:
    SiteSetting.objects.update_or_create(key=key, defaults={"value": value})


def calc_exam_duration_minutes(start_time: str, end_time: str) -> int:
    if start_time and end_time:
        try:
            s = datetime.fromisoformat(start_time)
            e = datetime.fromisoformat(end_time)
            mins = int((e - s).total_seconds() // 60)
            if mins > 0:
                return mins
        except Exception:
            pass
    return 30
