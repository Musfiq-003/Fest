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
            "short_title": c["badge_label"] if c["badge_label"] and c["badge_label"] != c["title"] else short_names.get(c["category"], c["title"]),
        }
        for c in contests
    ]
    mid = (len(items) + 1) // 2
    return [items[:mid], items[mid:]]


def get_footer_sponsors() -> List[Dict[str, Any]]:
    sections = SponsorSection.objects.filter(is_active=1).order_by("sort_order", "id")
    custom_raw = get_site_setting("footer_sponsor_sections", "").strip()
    if custom_raw:
        allowed = [s.strip().lower() for s in custom_raw.split(",") if s.strip()]
        priority = {name: (idx, name.title()) for idx, name in enumerate(allowed)}
    else:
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
        display_label = sec.title if custom_raw else label
        items = list(
            Sponsor.objects.filter(section=sec, is_active=1)
            .exclude(logo="")
            .order_by("sort_order", "id")
            .values("id", "name", "website", "logo")
        )
        if items:
            groups.append({"title": display_label, "order": order_idx, "items": items})
    groups.sort(key=lambda g: g["order"])
    return groups


SITE_CONFIG_DEFAULTS: Dict[str, Any] = {
    # Identity & Navigation
    "site_title": "Dr. M I Patwari National Fest - 2027",
    "site_short_name": "DMIPF '27",
    "site_tagline": "Let Infinity Be Your Limit",
    "site_logo": "/static/images/fest-logo-2027.png",
    "event_dates_label": "Jan 23–24, 2027",
    "nav_links": [
        {"label": "Home", "path": "/", "exact": True, "enabled": True},
        {"label": "Segments", "path": "/contests/", "exact": False, "enabled": True},
        {"label": "Schedule", "path": "/schedule/", "exact": False, "enabled": True},
        {"label": "Antiquity", "path": "/antiquity/", "exact": False, "enabled": True},
        {"label": "Track", "path": "/track/", "exact": False, "enabled": True},
        {"label": "Support", "path": "/support/", "exact": False, "enabled": True},
    ],
    # Hero & Stage
    "hero_doors_suffix": "One National Stage.",
    "hero_doors_cta": "View all segments",
    "hero_statement_suffix": "ONE NATIONAL STAGE.",
    "hero_statement_lead": (
        "Dr. M I Patwari National Fest - 2027 brings engineering, AI, robotics, and programming teams "
        "to Dhaka International University."
    ),
    "hero_ring_photos": [
        "/static/images/485731742_1660616124750383_3334489448459281581_n.jpg",
        "/static/images/485768630_1660790171399645_8965053968017450576_n.jpg",
        "/static/images/485052002_1660790504732945_994424546992852819_n.jpg",
        "/static/images/485121299_1660790178066311_8849096042171214127_n.jpg",
        "/static/images/485180904_1660791348066194_2043919447858953920_n.jpg",
        "/static/images/470164626_1339371337426422_2664181701264299462_n.jpg",
        "/static/images/470206446_1339368440760045_5318742185879826176_n.jpg",
        "/static/images/485358518_1660791344732861_2115531397876998441_n.jpg",
    ],
    # Home Page Copy
    "segments_heading": "Competition Lineup",
    "segments_cta_label": "Filter All Segments",
    "schedule_section_heading": "Schedule & Notices",
    "day1_badge": "Friday · Opening",
    "day1_title": "23 JAN",
    "day1_empty": "Check the full timetable for Day 1 sessions.",
    "day2_badge": "Saturday · Finals",
    "day2_title": "24 JAN",
    "day2_empty": "Finals & prize giving ceremony across all tracks.",
    "bulletins_badge": "Bulletins",
    "bulletins_title": "UPDATES",
    "bulletins_empty": "No active circulars right now.",
    "capacity_badge": "Live Team Capacity",
    "capacity_heading": "Going Fast",
    "fee_banner_heading": "THE FEE YOU SEE IS THE FEE YOU PAY. NO SURPRISES AT CHECKOUT.",
    "fee_banner_body": (
        "Preliminary idea and Kaggle stages are free to enter. Paid tracks verify mobile-banking "
        "transactions directly through your tracking code."
    ),
    "facts_prize_label": "Total Prize Pool",
    "facts_prize_subtext": "Distributed across champions and runners-up in all active segments.",
    "facts_segments_label": "National Segments",
    "facts_segments_subtext": "Robotics, hackathon, datathon, CTF, circuit solving, math olympiad, and quiz.",
    "guests_heading": "Guests & Jury",
    "steps_heading": "PICK → REGISTER → TRACK → COMPETE",
    "steps_cta_label": "Register Your Team",
    "steps_items": [
        {"num": "01", "title": "Pick Segment", "description": "Review team sizes, rules, and slot availability."},
        {"num": "02", "title": "Register Team", "description": "Get your instant dmipn- tracking code."},
        {"num": "03", "title": "Portal & Exam", "description": "Check payment approval and take online MCQ tests."},
        {"num": "04", "title": "Compete Onsite", "description": "Report at DIU on 23–24 January 2027."},
    ],
    "partners_heading_prefix": "Partners",
    "partners_heading_accent": "& Sponsors",
    "partners_subtext": "The clubs, departments and companies that make the national stage possible.",
    "partners_cta_label": "Become a Club Partner",
    # Venue & Maps
    "venue_flag": "Venue & Location",
    "venue_title_prefix": "Dhaka International",
    "venue_title_accent": "University",
    "venue_name": "Dhaka International University",
    "venue_address": "Satarkul, Badda, Dhaka-1212, Bangladesh",
    "venue_pin_label": "Fest venue",
    "venue_maps_search_url": (
        "https://www.google.com/maps/search/?api=1&query="
        "Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh"
    ),
    "venue_maps_dir_url": (
        "https://www.google.com/maps/dir/?api=1&destination="
        "Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh"
    ),
    "venue_maps_embed_url": (
        "https://www.google.com/maps?q="
        "Dhaka%20International%20University%2C%20Satarkul%2C%20Badda%2C%20Dhaka%201212%2C%20Bangladesh&output=embed"
    ),
    # Sub-pages & Policy
    "contests_page_title": "Competition Segments",
    "contests_page_subtitle": (
        "Filter all active tracks at Dr. M I Patwari National Fest - 2027. "
        "Check slot limits, rules, and team requirements."
    ),
    "schedule_page_title": "Schedule & Notices",
    "schedule_page_subtitle": "Full two-day event timetable and official organizing committee announcements.",
    "schedule_day1_tab": "Day 1 · 23 Jan",
    "schedule_day2_tab": "Day 2 · 24 Jan",
    "antiquity_page_title": "Antiquity Archive",
    "antiquity_page_subtitle": (
        "Past Dhaka International University carnivals and engineering fests in high-contrast poster photography."
    ),
    "club_partner_page_title": "Club Partner",
    "club_partner_page_subtitle": (
        "Register your university engineering or computing club as an official campus partner for 2027."
    ),
    "club_partner_whatsapp_url": "https://chat.whatsapp.com/JqK7J5pxDik79sptW1GZPh?s=qt&p=a&iam=2",
    "support_page_title": "Support Desk",
    "support_page_subtitle": (
        "Segment coordinators and organizing committee contacts for registration, technical rules, and logistics."
    ),
    "data_protection_title": "Data Protection",
    "data_protection_subtitle": (
        "How Dr. M I Patwari National Fest - 2027 handles participant, payment, and assessment records."
    ),
    "data_protection_sections": [
        {
            "title": "1. Registration Data",
            "body": (
                "Team names, participant identities, student IDs, contact numbers, T-shirt sizing, and transaction IDs "
                "are collected strictly for competition verification and event logistics."
            ),
        },
        {
            "title": "2. Portal & Exam Sessions",
            "body": (
                "Portal authentication relies on signed HTTP-only cookies. Online MCQ window-focus events are recorded "
                "solely to uphold fair competition and allow organizer review."
            ),
        },
        {
            "title": "3. Corrections & Removal",
            "body": (
                "To request updates or data deletion after the fest concludes, contact any listed coordinator on the "
                "Support page."
            ),
        },
    ],
    # Footer
    "footer_description": (
        "Organized by Department of CSE and EEE, Dhaka International University. "
        "Bringing together algorithmic thinkers, builders, and innovators."
    ),
    "footer_host_label": "Hosted By",
    "footer_host_name": "Dhaka International University",
    "footer_host_url": "https://diu.ac/",
    "footer_host_logo": "/static/images/diu-logo.png",
    "footer_copyright": "© 2027 DIU Computer Programming Club · Dhaka International University",
    "footer_credits_prefix": "Developed by",
    "footer_credits_name": "Brace Laboratory",
    "footer_credits_url": "https://www.bracelaboratory.com/",
    "footer_sponsor_sections": "",
    "footer_quick_links": [
        {"label": "Team Registration", "path": "/register/"},
        {"label": "Track Registration Status", "path": "/track/"},
        {"label": "Event Schedule", "path": "/schedule/"},
        {"label": "All Segments", "path": "/contests/"},
        {"label": "Club Partner", "path": "/club-partner/"},
        {"label": "Support", "path": "/support/"},
        {"label": "Data Protection", "path": "/data-protection/"},
    ],
}

_JSON_SETTING_KEYS = {
    "nav_links",
    "hero_ring_photos",
    "steps_items",
    "data_protection_sections",
    "footer_quick_links",
}


def _default_copy(val: Any) -> Any:
    if isinstance(val, (list, dict)):
        return json.loads(json.dumps(val))
    return val


def get_site_config() -> Dict[str, Any]:
    """Return full site configuration merged from defaults and SiteSetting rows."""
    cfg = {k: _default_copy(v) for k, v in SITE_CONFIG_DEFAULTS.items()}
    rows = SiteSetting.objects.all()
    for row in rows:
        key = row.key
        raw = row.value
        if key in _JSON_SETTING_KEYS:
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    cfg[key] = parsed
            except Exception:
                pass
        elif key in cfg:
            cfg[key] = raw
    return cfg


def save_site_config(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Persist known site config keys from payload into SiteSetting."""
    for key, default_val in SITE_CONFIG_DEFAULTS.items():
        if key not in payload:
            continue
        val = payload[key]
        if key in _JSON_SETTING_KEYS:
            if isinstance(val, str):
                try:
                    val = json.loads(val)
                except Exception:
                    continue
            if isinstance(val, list):
                set_site_setting(key, json.dumps(val))
        else:
            set_site_setting(key, str("" if val is None else val).strip() if default_val is not None else "")
    return get_site_config()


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
