import json
from typing import Any, Dict, List

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from ..auth_utils import get_session_user, hash_password, save_uploaded_file
from ..helpers import (
    enrich_contest,
    format_dt_display,
    generate_tracking_code,
    get_contest_configs,
    get_contests_with_counts,
    get_footer_segments,
    get_footer_sponsors,
    get_site_config,
    get_site_setting,
)
from ..models import (
    Announcement,
    Antiquity,
    ClubPartner,
    Contest,
    ContestPrize,
    ContestRule,
    ExamConfig,
    ExamQuestion,
    FestUser,
    Guest,
    GuestSection,
    Registration,
    ScheduleSlot,
    Sponsor,
    SponsorSection,
    SupportInfo,
    SupportInfoContest,
)
from . import parse_payload


@require_GET
def api_bootstrap(request):
    user = get_session_user(request)
    role = user.get("role") if user else None
    return JsonResponse(
        {
            "user": user,
            "is_manager": role in ("manager", "teachers"),
            "is_participant": role == "participant",
            "footer_segments": get_footer_segments(),
            "footer_sponsors": get_footer_sponsors(),
            "site_config": get_site_config(),
        }
    )


@require_GET
def api_home(request):
    contests = get_contests_with_counts(active_only=True)
    total_prize = sum(c["prize_pool"] for c in contests)
    track_count = len(contests)

    highlights = []
    for s in ScheduleSlot.objects.filter(is_highlight=1).select_related("contest").order_by("day", "sort_order", "id")[:6]:
        highlights.append(
            {
                "id": s.id,
                "day": s.day,
                "start_time": s.start_time,
                "end_time": s.end_time,
                "title": s.title,
                "location": s.location,
                "contest_id": s.contest_id,
                "contest_title": s.contest.title if s.contest else None,
                "speaker_or_lead": s.speaker_or_lead,
                "is_highlight": s.is_highlight,
            }
        )

    announcements = []
    for a in Announcement.objects.filter(is_published=1).order_by("-id")[:5]:
        announcements.append(
            {
                "id": a.id,
                "title": a.title,
                "body": a.body,
                "priority": a.priority,
                "created_at": a.created_at,
                "created_display": format_dt_display(a.created_at),
            }
        )

    guest_sections = []
    for gs in GuestSection.objects.filter(is_active=1).order_by("sort_order", "id"):
        g_rows = Guest.objects.filter(section=gs, is_active=1).order_by("sort_order", "id")
        guests_list = []
        for gr in g_rows:
            try:
                links = json.loads(gr.links_json or "[]")
            except Exception:
                links = []
            guests_list.append(
                {
                    "id": gr.id,
                    "name": gr.name,
                    "role": gr.role,
                    "bio": gr.bio,
                    "photo": gr.photo,
                    "links": links,
                }
            )
        if guests_list:
            guest_sections.append(
                {
                    "id": gs.id,
                    "title": gs.title,
                    "subtitle": gs.subtitle,
                    "guests": guests_list,
                }
            )

    club_partners = list(
        ClubPartner.objects.filter(is_approved=1)
        .order_by("-id")
        .values("id", "club_name", "university_name", "logo")
    )

    sponsor_sections = []
    for idx, ss in enumerate(SponsorSection.objects.filter(is_active=1).order_by("sort_order", "id")):
        sp_rows = list(
            Sponsor.objects.filter(section=ss, is_active=1)
            .order_by("sort_order", "id")
            .values("id", "name", "description", "website", "logo")
        )
        if sp_rows:
            sponsor_sections.append(
                {
                    "id": ss.id,
                    "title": ss.title,
                    "rtl": (idx % 2 == 0),
                    "sponsors": sp_rows,
                }
            )

    resp = JsonResponse(
        {
            "contests": contests,
            "total_prize": total_prize,
            "track_count": track_count,
            "highlights": highlights,
            "announcements": announcements,
            "guest_sections": guest_sections,
            "club_partners": club_partners,
            "sponsor_sections": sponsor_sections,
        }
    )
    resp["Cache-Control"] = "public, max-age=30, s-maxage=120, stale-while-revalidate=300"
    return resp


@require_GET
def api_contests_list(request):
    category = (request.GET.get("category") or "").strip()
    all_contests = get_contests_with_counts(active_only=True)
    categories = [[c["category"], c["title"]] for c in all_contests]
    filtered = [c for c in all_contests if c["category"] == category] if category else all_contests
    resp = JsonResponse(
        {
            "contests": filtered,
            "categories": categories,
            "selected_category": category,
        }
    )
    resp["Cache-Control"] = "public, max-age=30, s-maxage=120, stale-while-revalidate=300"
    return resp


@require_GET
def api_contest_detail(request, slug: str):
    row = Contest.objects.filter(slug=slug, is_active=1).first()
    if not row:
        return JsonResponse({"detail": "Segment not found"}, status=404)

    contest = enrich_contest(row)
    prizes = list(
        ContestPrize.objects.filter(contest=row).order_by("sort_order", "id").values("id", "prize_name", "prize_amount")
    )
    rules = list(
        ContestRule.objects.filter(contest=row).order_by("sort_order", "id").values("id", "rule_title", "rule_description")
    )
    reg_count = Registration.objects.filter(contest=row).count()

    support_ids = list(SupportInfoContest.objects.filter(contest=row).values_list("support_info_id", flat=True))
    supports = list(
        SupportInfo.objects.filter(id__in=support_ids, is_active=1)
        .order_by("id")
        .values("id", "name", "phone", "email")
    )

    exam_cfg_obj = ExamConfig.objects.filter(contest=row).first()
    exam_cfg = (
        {
            "contest_id": exam_cfg_obj.contest_id,
            "start_time": exam_cfg_obj.start_time,
            "end_time": exam_cfg_obj.end_time,
            "is_published": exam_cfg_obj.is_published,
            "answers_published": exam_cfg_obj.answers_published,
        }
        if exam_cfg_obj
        else None
    )
    q_count = ExamQuestion.objects.filter(contest=row).count()

    user = get_session_user(request)
    can_take_exam = False
    if user and user.get("role") == "participant":
        has_reg = (
            Registration.objects.filter(tracking_code=user.get("username", ""), contest=row)
            .exclude(status="rejected")
            .exists()
        )
        if has_reg and exam_cfg and exam_cfg["is_published"] and q_count > 0:
            can_take_exam = True

    return JsonResponse(
        {
            "contest": contest,
            "prizes": prizes,
            "rules": rules,
            "reg_count": reg_count,
            "supports": supports,
            "exam_cfg": exam_cfg,
            "q_count": q_count,
            "can_take_exam": can_take_exam,
        }
    )


@require_GET
def api_register_config(request):
    contests = get_contests_with_counts(active_only=True)
    return JsonResponse(
        {
            "contests": contests,
            "configs": get_contest_configs(),
        }
    )


@csrf_exempt
@require_http_methods(["POST"])
def api_register_submit(request):
    data = parse_payload(request)
    contest_id_str = str(data.get("contest", "")).strip()
    errors: List[str] = []

    c_row = Contest.objects.filter(id=int(contest_id_str), is_active=1).first() if contest_id_str.isdigit() else None
    if not c_row:
        errors.append("Please select a valid contest segment.")
    elif not c_row.is_registration_open:
        errors.append("Registration for this segment is currently closed.")

    team_name = str(data.get("team_name", "")).strip()
    leader_name = str(data.get("leader_name", "")).strip()
    leader_email = str(data.get("leader_email", "")).strip()
    leader_phone = str(data.get("leader_phone", "")).strip()
    leader_student_id = str(data.get("leader_student_id", "")).strip()
    institution = str(data.get("institution", "")).strip()
    department = str(data.get("department", "")).strip()
    leader_tshirt_size = str(data.get("leader_tshirt_size", "")).strip()
    idea = str(data.get("idea", "")).strip()
    payment_method = str(data.get("payment_method", "")).strip() or "bkash"
    transaction_id = str(data.get("transaction_id", "")).strip()

    if c_row:
        if c_row.fixed_university:
            institution = "Dhaka International University"
        if c_row.team_size_max > 1 and not team_name:
            errors.append("Team Name is required for multi-member segments.")
        if c_row.team_size_max == 1 and not team_name:
            team_name = leader_name

    if not leader_name:
        errors.append("Full Name is required.")
    if not leader_email or "@" not in leader_email:
        errors.append("Valid Email is required.")
    if not leader_phone:
        errors.append("Phone Number is required.")
    if not leader_student_id:
        errors.append("Student ID is required.")
    if not institution:
        errors.append("University / Institution is required.")
    if not department:
        errors.append("Department is required.")
    if c_row and c_row.is_tshirt and not leader_tshirt_size:
        errors.append("T-Shirt Size is required.")

    members: List[Dict[str, str]] = []
    raw_members = data.get("members")
    if isinstance(raw_members, list) and c_row and c_row.team_size_max > 1:
        for i, m in enumerate(raw_members):
            idx = i + 2
            if idx > c_row.team_size_max:
                break
            m = m if isinstance(m, dict) else {}
            m_name = str(m.get("name", "")).strip()
            m_email = str(m.get("email", "")).strip()
            m_phone = str(m.get("phone", "")).strip()
            m_sid = str(m.get("student_id", "")).strip()
            m_inst = "Dhaka International University" if c_row.fixed_university else str(m.get("institution", "")).strip()
            m_dept = str(m.get("department", "")).strip()
            m_ts = str(m.get("tshirt_size", "")).strip()
            has_any = any([m_name, m_email, m_phone, m_sid, str(m.get("institution", "")).strip(), m_dept])
            if idx <= c_row.team_size_min or has_any:
                if not m_name or not m_email or not m_phone or not m_sid or not m_inst or not m_dept:
                    errors.append(f"Please complete all required fields for Member {idx}.")
                elif c_row.is_tshirt and not m_ts:
                    errors.append(f"Please select T-Shirt size for Member {idx}.")
                members.append(
                    {
                        "name": m_name,
                        "email": m_email,
                        "phone": m_phone,
                        "student_id": m_sid,
                        "institution": m_inst,
                        "department": m_dept,
                        "tshirt_size": m_ts,
                    }
                )
    elif c_row and c_row.team_size_max > 1:
        for idx in range(2, c_row.team_size_max + 1):
            m_name = str(data.get(f"member_{idx}_name", "")).strip()
            m_email = str(data.get(f"member_{idx}_email", "")).strip()
            m_phone = str(data.get(f"member_{idx}_phone", "")).strip()
            m_sid = str(data.get(f"member_{idx}_student_id", "")).strip()
            m_inst = "Dhaka International University" if c_row.fixed_university else str(data.get(f"member_{idx}_institution", "")).strip()
            m_dept = str(data.get(f"member_{idx}_department", "")).strip()
            m_ts = str(data.get(f"member_{idx}_tshirt_size", "")).strip()
            has_any = any([m_name, m_email, m_phone, m_sid, str(data.get(f"member_{idx}_institution", "")).strip(), m_dept])
            if idx <= c_row.team_size_min or has_any:
                if not m_name or not m_email or not m_phone or not m_sid or not m_inst or not m_dept:
                    errors.append(f"Please complete all required fields for Member {idx}.")
                elif c_row.is_tshirt and not m_ts:
                    errors.append(f"Please select T-Shirt size for Member {idx}.")
                members.append(
                    {
                        "name": m_name,
                        "email": m_email,
                        "phone": m_phone,
                        "student_id": m_sid,
                        "institution": m_inst,
                        "department": m_dept,
                        "tshirt_size": m_ts,
                    }
                )

    if c_row and c_row.is_hackathon:
        if not idea:
            errors.append("Project Idea description is required.")
        elif len(idea.split()) > 500:
            errors.append("Project Idea must not exceed 500 words.")

    is_free_stage = False
    if c_row:
        if c_row.is_hackathon or c_row.skip_payment or c_row.registration_fee == 0:
            is_free_stage = True
        elif payment_method in ("bkash", "nagad", "rocket") and not transaction_id:
            errors.append("Transaction ID is required for mobile banking payments.")

    if errors:
        return JsonResponse({"ok": False, "errors": errors}, status=400)

    code = generate_tracking_code()
    fee_amount = 0 if is_free_stage else c_row.registration_fee
    pay_method_final = "free" if is_free_stage else payment_method
    status_final = "verified" if is_free_stage else "pending"

    Registration.objects.create(
        tracking_code=code,
        contest=c_row,
        team_name=team_name or leader_name,
        leader_name=leader_name,
        leader_email=leader_email,
        leader_phone=leader_phone,
        leader_student_id=leader_student_id,
        institution=institution,
        department=department,
        leader_tshirt_size=leader_tshirt_size,
        members_json=json.dumps(members),
        member_count=1 + len(members),
        idea=idea,
        payment_method=pay_method_final,
        transaction_id=transaction_id,
        fee_amount=fee_amount,
        status=status_final,
    )
    if not FestUser.objects.filter(username=code).exists():
        FestUser.objects.create(
            username=code,
            password_hash=hash_password(code),
            role="participant",
            full_name=leader_name,
        )

    return JsonResponse(
        {
            "ok": True,
            "tracking_code": code,
            "message": f"Registration submitted! Your tracking code is {code}.",
        },
        status=201,
    )


@require_GET
def api_track(request):
    code_clean = (request.GET.get("code") or "").strip()
    reg = None
    members: List[Dict[str, str]] = []
    not_found = False

    if code_clean:
        row = Registration.objects.select_related("contest").filter(tracking_code__iexact=code_clean).first()
        if row:
            reg = {
                "id": row.id,
                "tracking_code": row.tracking_code,
                "contest_id": row.contest_id,
                "contest_title": row.contest.title,
                "contest_slug": row.contest.slug,
                "contest_venue": row.contest.venue,
                "contest_event_date": row.contest.event_date,
                "team_name": row.team_name,
                "leader_name": row.leader_name,
                "leader_email": row.leader_email,
                "leader_phone": row.leader_phone,
                "leader_student_id": row.leader_student_id,
                "institution": row.institution,
                "department": row.department,
                "leader_tshirt_size": row.leader_tshirt_size,
                "member_count": row.member_count,
                "idea": row.idea,
                "payment_method": row.payment_method,
                "transaction_id": row.transaction_id,
                "fee_amount": row.fee_amount,
                "status": row.status,
                "admin_note": row.admin_note,
                "created_at": row.created_at,
                "created_display": format_dt_display(row.created_at),
            }
            try:
                members = json.loads(row.members_json or "[]")
            except Exception:
                members = []
        else:
            not_found = True

    return JsonResponse(
        {
            "code": code_clean,
            "reg": reg,
            "members": members,
            "not_found": not_found,
        }
    )


@require_GET
def api_schedule(request):
    slots = [
        {
            "id": s.id,
            "day": s.day,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "title": s.title,
            "location": s.location,
            "contest_title": s.contest.title if s.contest else None,
            "contest_slug": s.contest.slug if s.contest else None,
            "speaker_or_lead": s.speaker_or_lead,
            "is_highlight": s.is_highlight,
        }
        for s in ScheduleSlot.objects.select_related("contest").order_by("day", "sort_order", "id")
    ]
    announcements = [
        {
            "id": a.id,
            "title": a.title,
            "body": a.body,
            "priority": a.priority,
            "created_at": a.created_at,
            "created_display": format_dt_display(a.created_at),
        }
        for a in Announcement.objects.filter(is_published=1).order_by("-id")
    ]
    resp = JsonResponse({"slots": slots, "announcements": announcements})
    resp["Cache-Control"] = "public, max-age=30, s-maxage=120, stale-while-revalidate=300"
    return resp


@require_GET
def api_antiquity(request):
    items = []
    for r in Antiquity.objects.all().order_by("sort_order", "id"):
        try:
            images = json.loads(r.images_json or "[]")
        except Exception:
            images = []
        items.append(
            {
                "id": r.id,
                "title": r.title,
                "description": r.description,
                "images": images,
            }
        )
    resp = JsonResponse({"antiquities": items})
    resp["Cache-Control"] = "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
    return resp


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_club_partner(request):
    whatsapp_url = get_site_setting("club_partner_whatsapp_url")
    if request.method == "GET":
        return JsonResponse({"whatsapp_url": whatsapp_url})

    data = parse_payload(request)
    club_name = str(data.get("club_name", "")).strip()
    university_name = str(data.get("university_name", "")).strip()
    representative_name = str(data.get("representative_name", "")).strip()
    email = str(data.get("email", "")).strip()
    phone = str(data.get("phone", "")).strip()
    logo_file = request.FILES.get("logo")

    errors = []
    if not club_name:
        errors.append("Club Name is required.")
    if not university_name:
        errors.append("University Name is required.")
    if not representative_name:
        errors.append("Club Representative Name is required.")
    if not email or "@" not in email:
        errors.append("Valid Email is required.")
    if not phone:
        errors.append("Phone Number (WhatsApp) is required.")
    if not logo_file:
        errors.append("Club Logo image is required.")

    if errors:
        return JsonResponse({"ok": False, "errors": errors}, status=400)

    logo_url = save_uploaded_file(logo_file, prefix="club_")
    ClubPartner.objects.create(
        club_name=club_name,
        university_name=university_name,
        representative_name=representative_name,
        email=email,
        phone=phone,
        logo=logo_url,
        is_approved=0,
    )
    return JsonResponse(
        {
            "ok": True,
            "submitted_club": club_name,
            "whatsapp_url": whatsapp_url,
        },
        status=201,
    )


@require_GET
def api_support(request):
    rows = list(SupportInfo.objects.filter(is_active=1).order_by("id"))
    links = SupportInfoContest.objects.select_related("contest").order_by("contest__sort_order", "contest__id")
    seg_map: Dict[int, List[str]] = {}
    for lk in links:
        seg_map.setdefault(lk.support_info_id, []).append(lk.contest.title)

    supports = [
        {
            "id": r.id,
            "name": r.name,
            "phone": r.phone,
            "email": r.email,
            "segments": seg_map.get(r.id, []),
        }
        for r in rows
    ]
    resp = JsonResponse({"supports": supports})
    resp["Cache-Control"] = "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
    return resp
