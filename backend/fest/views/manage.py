import csv
import io
import json
from typing import Any, Dict, List, Optional

from django.db.models import Q, Sum
from django.http import HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from ..auth_utils import hash_password, require_manager, save_uploaded_file, verify_password
from ..helpers import (
    CATEGORY_LABELS,
    SITE_CONFIG_DEFAULTS,
    calc_exam_duration_minutes,
    enrich_contest,
    format_dt_display,
    get_contests_with_counts,
    get_site_config,
    get_site_setting,
    save_site_config,
    set_site_setting,
    slugify,
)
from ..models import (
    Announcement,
    Antiquity,
    ClubPartner,
    Contest,
    ContestPrize,
    ContestRule,
    ExamAttempt,
    ExamConfig,
    ExamQuestion,
    FestUser,
    Guest,
    GuestSection,
    PaymentInfo,
    PaymentInfoContest,
    Registration,
    ScheduleSlot,
    Sponsor,
    SponsorSection,
    SupportInfo,
    SupportInfoContest,
)
from ..seed import DEFAULT_EXAM_RULES
from . import parse_payload


def _auth_err():
    return JsonResponse({"detail": "Organizer authentication required"}, status=401)


def _as_bool_int(val: Any) -> int:
    if isinstance(val, bool):
        return 1 if val else 0
    if str(val).lower() in ("1", "true", "on", "yes"):
        return 1
    return 0


def _as_int(val: Any, default: int = 0) -> int:
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


# --- Dashboard ---


@require_GET
def api_manage_dashboard(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    contests = get_contests_with_counts(active_only=False)
    total_regs = Registration.objects.count()
    pending_count = Registration.objects.filter(status__in=["pending", "payment_checking"]).count()
    verified_count = Registration.objects.filter(status="verified").count()
    verified_fees = Registration.objects.filter(status="verified").aggregate(total=Sum("fee_amount"))["total"] or 0

    pending_queue = []
    for r in (
        Registration.objects.select_related("contest")
        .filter(status__in=["pending", "payment_checking"])
        .order_by("-id")[:10]
    ):
        pending_queue.append(
            {
                "id": r.id,
                "tracking_code": r.tracking_code,
                "team_name": r.team_name,
                "institution": r.institution,
                "contest_title": r.contest.title,
                "payment_method": r.payment_method,
                "transaction_id": r.transaction_id,
                "created_display": format_dt_display(r.created_at),
            }
        )

    return JsonResponse(
        {
            "user": user,
            "contests": contests,
            "total_regs": total_regs,
            "pending_count": pending_count,
            "verified_count": verified_count,
            "verified_fees": verified_fees,
            "pending_queue": pending_queue,
        }
    )


# --- Registrations ---


@require_GET
def api_manage_registrations(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    q = (request.GET.get("q") or "").strip()
    contest_id = (request.GET.get("contest") or "").strip()
    status = (request.GET.get("status") or "").strip()
    export = request.GET.get("export") or ""
    page = max(1, _as_int(request.GET.get("page"), 1))

    qs = Registration.objects.select_related("contest").all().order_by("-id")
    if contest_id.isdigit():
        qs = qs.filter(contest_id=int(contest_id))
    if status:
        qs = qs.filter(status=status)
    if q:
        qs = qs.filter(
            Q(tracking_code__icontains=q)
            | Q(team_name__icontains=q)
            | Q(institution__icontains=q)
            | Q(leader_name__icontains=q)
            | Q(transaction_id__icontains=q)
        )

    if export == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(
            [
                "ID", "Tracking Code", "Segment", "Team Name", "Leader Name",
                "Email", "Phone", "Student ID", "Institution", "Department",
                "Members", "Payment Method", "Transaction ID", "Fee", "Status", "Created At",
            ]
        )
        for r in qs:
            writer.writerow(
                [
                    r.id, r.tracking_code, r.contest.title, r.team_name, r.leader_name,
                    r.leader_email, r.leader_phone, r.leader_student_id, r.institution,
                    r.department, r.member_count, r.payment_method, r.transaction_id,
                    r.fee_amount, r.status, r.created_at,
                ]
            )
        resp = HttpResponse(buf.getvalue(), content_type="text/csv")
        resp["Content-Disposition"] = "attachment; filename=registrations.csv"
        return resp

    per_page = 20
    total = qs.count()
    total_pages = max(1, (total + per_page - 1) // per_page)
    page = min(page, total_pages)
    offset = (page - 1) * per_page

    regs = [
        {
            "id": r.id,
            "tracking_code": r.tracking_code,
            "team_name": r.team_name,
            "leader_name": r.leader_name,
            "institution": r.institution,
            "contest_title": r.contest.title,
            "payment_method": r.payment_method,
            "fee_amount": r.fee_amount,
            "transaction_id": r.transaction_id,
            "status": r.status,
        }
        for r in qs[offset : offset + per_page]
    ]

    return JsonResponse(
        {
            "registrations": regs,
            "contests": get_contests_with_counts(active_only=False),
            "q": q,
            "selected_contest": contest_id,
            "selected_status": status,
            "page": page,
            "total_pages": total_pages,
            "total_count": total,
        }
    )


@csrf_exempt
@require_http_methods(["GET", "DELETE"])
def api_manage_registration_detail(request, reg_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    row = Registration.objects.select_related("contest").filter(id=reg_id).first()
    if not row:
        return JsonResponse({"detail": "Registration not found"}, status=404)

    if request.method == "DELETE":
        row.delete()
        return JsonResponse({"ok": True, "message": "Registration deleted."})

    try:
        members = json.loads(row.members_json or "[]")
    except Exception:
        members = []

    reg = {
        "id": row.id,
        "tracking_code": row.tracking_code,
        "contest_id": row.contest_id,
        "contest_title": row.contest.title,
        "contest_slug": row.contest.slug,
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
        "created_display": format_dt_display(row.created_at),
    }
    return JsonResponse({"reg": reg, "members": members})


@csrf_exempt
@require_http_methods(["POST"])
def api_manage_registration_status(request, reg_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    row = Registration.objects.filter(id=reg_id).first()
    if not row:
        return JsonResponse({"detail": "Registration not found"}, status=404)

    data = parse_payload(request)
    action = str(data.get("action", "")).strip()
    status_map = {
        "verify": "verified",
        "verified": "verified",
        "checking": "payment_checking",
        "payment_checking": "payment_checking",
        "reject": "rejected",
        "rejected": "rejected",
        "pending": "pending",
    }
    new_status = status_map.get(action)
    if new_status:
        row.status = new_status
        if "admin_note" in data:
            row.admin_note = str(data.get("admin_note", "")).strip()
        row.save()
    return JsonResponse({"ok": True, "status": row.status, "message": f"Registration status updated to {row.status}."})


# --- Contests ---


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_contests(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "GET":
        return JsonResponse({"contests": get_contests_with_counts(active_only=False), "categories": CATEGORY_LABELS})

    data = parse_payload(request)
    title = str(data.get("title", "")).strip()
    if not title:
        return JsonResponse({"ok": False, "error": "Title is required."}, status=400)

    base_slug = slugify(title)
    slug = base_slug
    idx_s = 2
    while Contest.objects.filter(slug=slug).exists():
        slug = f"{base_slug}-{idx_s}"
        idx_s += 1

    category = str(data.get("category", "")).strip() or slug.replace("-", "_")
    max_slots_str = str(data.get("max_slots", "") or "").strip()
    max_slots = int(max_slots_str) if max_slots_str.isdigit() else None
    deadline = str(data.get("registration_deadline", "")).strip()
    if deadline and len(deadline) == 16:
        deadline = deadline + ":00+06:00"

    prizes_in = data.get("prizes") if isinstance(data.get("prizes"), list) else []
    rules_in = data.get("rules") if isinstance(data.get("rules"), list) else []
    prize_pool = _as_int(data.get("prize_pool"), 0)
    if prize_pool == 0 and prizes_in:
        for p in prizes_in:
            digits = "".join(ch for ch in str(p.get("prize_amount", "")) if ch.isdigit())
            if digits:
                prize_pool += int(digits)

    c_obj = Contest.objects.create(
        slug=slug,
        category=category,
        title=title,
        badge_label=str(data.get("badge_label", "")).strip() or title,
        tagline=str(data.get("tagline", "")).strip(),
        description=str(data.get("description", "")).strip(),
        rules_book_url=str(data.get("rules_book_url", "")).strip(),
        eligibility=str(data.get("eligibility", "Open to all university & college students")).strip(),
        team_size_min=max(1, _as_int(data.get("team_size_min"), 1)),
        team_size_max=max(1, _as_int(data.get("team_size_max"), 1)),
        registration_fee=max(0, _as_int(data.get("registration_fee"), 0)),
        fee_display=str(data.get("fee_display", "")).strip(),
        prize_pool=prize_pool,
        max_slots=max_slots,
        registration_deadline=deadline,
        venue=str(data.get("venue", "")).strip(),
        event_date=str(data.get("event_date", "")).strip(),
        is_registration_open=_as_bool_int(data.get("is_registration_open", 1)),
        is_tshirt=_as_bool_int(data.get("is_tshirt", 1)),
        fixed_university=_as_bool_int(data.get("fixed_university", 0)),
        is_hackathon=_as_bool_int(data.get("is_hackathon", 0)),
        skip_payment=_as_bool_int(data.get("skip_payment", 0)),
        is_featured=_as_bool_int(data.get("is_featured", 1)),
        is_active=_as_bool_int(data.get("is_active", 1)),
        sort_order=_as_int(data.get("sort_order", data.get("order")), 0),
    )

    for idx, p in enumerate(prizes_in):
        pn = str(p.get("prize_name", "")).strip()
        pa = str(p.get("prize_amount", "")).strip()
        if pn or pa:
            ContestPrize.objects.create(contest=c_obj, prize_name=pn, prize_amount=pa, sort_order=idx)
    for idx, r in enumerate(rules_in):
        rt = str(r.get("rule_title", "")).strip()
        rd = str(r.get("rule_description", "")).strip()
        if rt or rd:
            ContestRule.objects.create(contest=c_obj, rule_title=rt, rule_description=rd, sort_order=idx)
    ExamConfig.objects.get_or_create(contest=c_obj, defaults={"exam_rules_json": json.dumps(DEFAULT_EXAM_RULES)})

    return JsonResponse({"ok": True, "id": c_obj.id, "message": f"Segment '{title}' created."}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "POST"])
def api_manage_contest_edit(request, contest_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    c_obj = Contest.objects.filter(id=contest_id).first()
    if not c_obj:
        return JsonResponse({"detail": "Segment not found"}, status=404)

    if request.method == "GET":
        prizes = list(ContestPrize.objects.filter(contest=c_obj).order_by("sort_order", "id").values("prize_name", "prize_amount"))
        rules = list(ContestRule.objects.filter(contest=c_obj).order_by("sort_order", "id").values("rule_title", "rule_description"))
        return JsonResponse(
            {
                "contest": enrich_contest(c_obj),
                "prizes": prizes,
                "rules": rules,
                "categories": CATEGORY_LABELS,
            }
        )

    data = parse_payload(request)
    title = str(data.get("title", "")).strip()
    if not title:
        return JsonResponse({"ok": False, "error": "Title is required."}, status=400)

    max_slots_str = str(data.get("max_slots", "") or "").strip()
    max_slots = int(max_slots_str) if max_slots_str.isdigit() else None
    deadline = str(data.get("registration_deadline", "")).strip()
    if deadline and len(deadline) == 16:
        deadline = deadline + ":00+06:00"

    prizes_in = data.get("prizes") if isinstance(data.get("prizes"), list) else []
    rules_in = data.get("rules") if isinstance(data.get("rules"), list) else []
    prize_sum = 0
    for p in prizes_in:
        digits = "".join(ch for ch in str(p.get("prize_amount", "")) if ch.isdigit())
        if digits:
            prize_sum += int(digits)

    c_obj.title = title
    if "badge_label" in data:
        c_obj.badge_label = str(data.get("badge_label", "")).strip() or title
    if "category" in data and str(data.get("category", "")).strip():
        c_obj.category = str(data.get("category", "")).strip()
    c_obj.tagline = str(data.get("tagline", "")).strip()
    c_obj.description = str(data.get("description", "")).strip()
    c_obj.rules_book_url = str(data.get("rules_book_url", "")).strip()
    c_obj.eligibility = str(data.get("eligibility", "")).strip()
    c_obj.team_size_min = max(1, _as_int(data.get("team_size_min"), 1))
    c_obj.team_size_max = max(1, _as_int(data.get("team_size_max"), 1))
    c_obj.registration_fee = max(0, _as_int(data.get("registration_fee"), 0))
    if "fee_display" in data:
        c_obj.fee_display = str(data.get("fee_display", "")).strip()
    c_obj.prize_pool = prize_sum if prize_sum > 0 else _as_int(data.get("prize_pool"), c_obj.prize_pool)
    c_obj.max_slots = max_slots
    c_obj.registration_deadline = deadline
    c_obj.venue = str(data.get("venue", "")).strip()
    c_obj.event_date = str(data.get("event_date", "")).strip()
    c_obj.is_registration_open = _as_bool_int(data.get("is_registration_open", 0))
    c_obj.is_tshirt = _as_bool_int(data.get("is_tshirt", 0))
    c_obj.fixed_university = _as_bool_int(data.get("fixed_university", 0))
    if "is_hackathon" in data:
        c_obj.is_hackathon = _as_bool_int(data.get("is_hackathon", 0))
    if "skip_payment" in data:
        c_obj.skip_payment = _as_bool_int(data.get("skip_payment", 0))
    c_obj.is_featured = _as_bool_int(data.get("is_featured", 0))
    c_obj.is_active = _as_bool_int(data.get("is_active", 0))
    c_obj.sort_order = _as_int(data.get("sort_order", data.get("order")), 0)
    c_obj.save()

    ContestPrize.objects.filter(contest=c_obj).delete()
    for idx, p in enumerate(prizes_in):
        pn = str(p.get("prize_name", "")).strip()
        pa = str(p.get("prize_amount", "")).strip()
        if pn or pa:
            ContestPrize.objects.create(contest=c_obj, prize_name=pn, prize_amount=pa, sort_order=idx)

    ContestRule.objects.filter(contest=c_obj).delete()
    for idx, r in enumerate(rules_in):
        rt = str(r.get("rule_title", "")).strip()
        rd = str(r.get("rule_description", "")).strip()
        if rt or rd:
            ContestRule.objects.create(contest=c_obj, rule_title=rt, rule_description=rd, sort_order=idx)

    return JsonResponse({"ok": True, "message": f"Updated '{title}' successfully."})


@csrf_exempt
@require_http_methods(["POST"])
def api_manage_contest_toggle(request, contest_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    c_obj = Contest.objects.filter(id=contest_id).first()
    if not c_obj:
        return JsonResponse({"detail": "Segment not found"}, status=404)
    c_obj.is_registration_open = 1 - c_obj.is_registration_open
    c_obj.save(update_fields=["is_registration_open"])
    return JsonResponse({"ok": True, "is_registration_open": c_obj.is_registration_open})


@csrf_exempt
@require_http_methods(["DELETE", "POST"])
def api_manage_contest_delete(request, contest_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    Contest.objects.filter(id=contest_id).delete()
    return JsonResponse({"ok": True, "message": "Segment deleted."})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_contest_exam(request, contest_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    c_obj = Contest.objects.filter(id=contest_id).first()
    if not c_obj:
        return JsonResponse({"detail": "Segment not found"}, status=404)

    if request.method == "POST":
        data = parse_payload(request)
        form_type = str(data.get("form_type", "")).strip()
        cfg, _ = ExamConfig.objects.get_or_create(
            contest=c_obj, defaults={"exam_rules_json": json.dumps(DEFAULT_EXAM_RULES)}
        )
        msg = "Saved."
        if form_type == "config":
            cfg.start_time = str(data.get("start_time", data.get("cfg-start_time", ""))).strip()
            cfg.end_time = str(data.get("end_time", data.get("cfg-end_time", ""))).strip()
            cfg.is_published = _as_bool_int(data.get("is_published", data.get("cfg-is_published", 0)))
            cfg.tab_switch_warning = str(data.get("tab_switch_warning", data.get("cfg-tab_switch_warning", ""))).strip()
            cfg.save()
            msg = "Exam schedule and timing saved."
        elif form_type == "toggle_publish_answers":
            cfg.answers_published = 1 - cfg.answers_published
            cfg.save(update_fields=["answers_published"])
            msg = "Answer publication visibility toggled."
        elif form_type == "save_rules_book":
            c_obj.rules_book_url = str(data.get("rules_book_url", "")).strip()
            c_obj.save(update_fields=["rules_book_url"])
            msg = "Rules book link saved."
        elif form_type == "save_rules":
            raw_rules = data.get("rule_items") if isinstance(data.get("rule_items"), list) else []
            items = [str(x).strip() for x in raw_rules if str(x).strip()]
            cfg.exam_rules_json = json.dumps(items)
            cfg.save(update_fields=["exam_rules_json"])
            msg = "Exam rules saved."
        elif form_type == "add_question":
            q_text = str(data.get("question_text", data.get("q-question_text", ""))).strip()
            oa = str(data.get("option_a", data.get("q-option_a", ""))).strip()
            ob = str(data.get("option_b", data.get("q-option_b", ""))).strip()
            oc = str(data.get("option_c", data.get("q-option_c", ""))).strip()
            od = str(data.get("option_d", data.get("q-option_d", ""))).strip()
            corr = (str(data.get("correct_option", data.get("q-correct_option", "A"))).strip().upper() or "A")
            marks = max(1, _as_int(data.get("marks", data.get("q-marks")), 1))
            order = _as_int(data.get("sort_order", data.get("q-order")), 0)
            img_file = request.FILES.get("question_image") or request.FILES.get("q-question_image")
            img_url = save_uploaded_file(img_file, prefix="q_") if img_file else ""
            if q_text and oa and ob and oc and od:
                ExamQuestion.objects.create(
                    contest=c_obj,
                    question_text=q_text,
                    question_image=img_url,
                    option_a=oa,
                    option_b=ob,
                    option_c=oc,
                    option_d=od,
                    correct_option=corr,
                    marks=marks,
                    sort_order=order,
                )
                msg = "MCQ Question added."
        return JsonResponse({"ok": True, "message": msg})

    cfg_row = ExamConfig.objects.filter(contest=c_obj).first()
    cfg = (
        {
            "contest_id": c_obj.id,
            "start_time": cfg_row.start_time,
            "end_time": cfg_row.end_time,
            "is_published": cfg_row.is_published,
            "answers_published": cfg_row.answers_published,
            "tab_switch_warning": cfg_row.tab_switch_warning,
            "exam_rules_json": cfg_row.exam_rules_json,
        }
        if cfg_row
        else {
            "contest_id": c_obj.id,
            "start_time": "",
            "end_time": "",
            "is_published": 1,
            "answers_published": 0,
            "tab_switch_warning": "Switching tabs or leaving the exam window is not allowed during the exam!",
            "exam_rules_json": json.dumps(DEFAULT_EXAM_RULES),
        }
    )
    try:
        exam_rules = json.loads(cfg.get("exam_rules_json") or "[]")
    except Exception:
        exam_rules = DEFAULT_EXAM_RULES

    questions = list(
        ExamQuestion.objects.filter(contest=c_obj)
        .order_by("sort_order", "id")
        .values("id", "question_text", "question_image", "option_a", "option_b", "option_c", "option_d", "correct_option", "marks", "sort_order")
    )

    submissions = []
    attempts_by_reg: Dict[int, ExamAttempt] = {}
    for ea in ExamAttempt.objects.filter(contest=c_obj).order_by("id"):
        attempts_by_reg[ea.registration_id] = ea
    for r in Registration.objects.filter(contest=c_obj).order_by("-id"):
        ea = attempts_by_reg.get(r.id)
        submissions.append(
            {
                "id": r.id,
                "tracking_code": r.tracking_code,
                "team_name": r.team_name,
                "leader_name": r.leader_name,
                "status": r.status,
                "attempt_id": ea.id if ea else None,
                "score": ea.score if ea else 0,
                "total_marks": ea.total_marks if ea else 0,
                "is_locked": ea.is_locked if ea else 0,
                "lock_reason": ea.lock_reason if ea else "",
                "submitted_at": ea.submitted_at if ea else "",
                "created_display": format_dt_display(r.created_at),
            }
        )

    return JsonResponse(
        {
            "contest": enrich_contest(c_obj),
            "cfg": cfg,
            "exam_rules": exam_rules,
            "questions": questions,
            "submissions": submissions,
            "duration_mins": calc_exam_duration_minutes(cfg.get("start_time", ""), cfg.get("end_time", "")),
        }
    )


@csrf_exempt
@require_http_methods(["DELETE", "POST"])
def api_manage_question_delete(request, contest_id: int, qid: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    ExamQuestion.objects.filter(id=qid, contest_id=contest_id).delete()
    return JsonResponse({"ok": True, "message": "Question removed."})


@csrf_exempt
@require_http_methods(["POST"])
def api_manage_attempt_unlock(request, contest_id: int, aid: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    ExamAttempt.objects.filter(id=aid, contest_id=contest_id).update(is_locked=0, lock_reason="")
    return JsonResponse({"ok": True, "message": "Participant unlocked."})


# --- Sponsors ---


@require_GET
def api_manage_sponsors(request):
    user = require_manager(request)
    if not user:
        return _auth_err()
    sections = list(SponsorSection.objects.all().order_by("sort_order", "id").values("id", "title", "sort_order", "is_active"))
    sponsors = [
        {
            "id": sp.id,
            "section_id": sp.section_id,
            "section_title": sp.section.title if sp.section else None,
            "name": sp.name,
            "description": sp.description,
            "website": sp.website,
            "logo": sp.logo,
            "sort_order": sp.sort_order,
            "is_active": sp.is_active,
        }
        for sp in Sponsor.objects.select_related("section").order_by("sort_order", "-id")
    ]
    return JsonResponse({"sections": sections, "sponsors": sponsors})


@csrf_exempt
@require_http_methods(["GET", "POST", "PUT", "DELETE"])
def api_manage_sponsor_section(request, sec_id: Optional[int] = None):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "DELETE":
        if sec_id:
            SponsorSection.objects.filter(id=sec_id).delete()
        return JsonResponse({"ok": True})

    if request.method == "GET":
        section = {"id": None, "title": "", "sort_order": 0, "is_active": 1}
        if sec_id:
            row = SponsorSection.objects.filter(id=sec_id).first()
            if row:
                section = {"id": row.id, "title": row.title, "sort_order": row.sort_order, "is_active": row.is_active}
        return JsonResponse({"section": section})

    data = parse_payload(request)
    title = str(data.get("title", "")).strip()
    order = _as_int(data.get("sort_order", data.get("order")), 0)
    is_active = _as_bool_int(data.get("is_active", 0))
    if sec_id:
        SponsorSection.objects.filter(id=sec_id).update(title=title, sort_order=order, is_active=is_active)
    else:
        SponsorSection.objects.create(title=title, sort_order=order, is_active=is_active)
    return JsonResponse({"ok": True, "message": "Sponsor section saved."})


@csrf_exempt
@require_http_methods(["GET", "POST", "PUT", "DELETE"])
def api_manage_sponsor_item(request, sp_id: Optional[int] = None):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "DELETE":
        if sp_id:
            Sponsor.objects.filter(id=sp_id).delete()
        return JsonResponse({"ok": True})

    sections = list(SponsorSection.objects.all().order_by("sort_order", "id").values("id", "title"))
    if request.method == "GET":
        sponsor = {
            "id": None,
            "section_id": sections[0]["id"] if sections else None,
            "name": "",
            "description": "",
            "website": "",
            "logo": "",
            "sort_order": 0,
            "is_active": 1,
        }
        if sp_id:
            row = Sponsor.objects.filter(id=sp_id).first()
            if row:
                sponsor = {
                    "id": row.id,
                    "section_id": row.section_id,
                    "name": row.name,
                    "description": row.description,
                    "website": row.website,
                    "logo": row.logo,
                    "sort_order": row.sort_order,
                    "is_active": row.is_active,
                }
        return JsonResponse({"sponsor": sponsor, "sections": sections})

    data = parse_payload(request)
    section_id = _as_int(data.get("section_id"), 1)
    name = str(data.get("name", "")).strip()
    description = str(data.get("description", "")).strip()
    website = str(data.get("website", "")).strip()
    order = _as_int(data.get("sort_order", data.get("order")), 0)
    is_active = _as_bool_int(data.get("is_active", 0))
    logo_file = request.FILES.get("logo")

    logo_url = ""
    if logo_file:
        logo_url = save_uploaded_file(logo_file, prefix="sp_")
    elif sp_id:
        old = Sponsor.objects.filter(id=sp_id).first()
        logo_url = old.logo if old else ""

    if sp_id:
        Sponsor.objects.filter(id=sp_id).update(
            section_id=section_id, name=name, description=description, website=website,
            logo=logo_url, sort_order=order, is_active=is_active,
        )
    else:
        Sponsor.objects.create(
            section_id=section_id, name=name, description=description, website=website,
            logo=logo_url, sort_order=order, is_active=is_active,
        )
    return JsonResponse({"ok": True, "message": "Sponsor saved."})


@csrf_exempt
@require_http_methods(["POST"])
def api_manage_sponsor_toggle(request, sp_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    sp = Sponsor.objects.filter(id=sp_id).first()
    if sp:
        sp.is_active = 1 - sp.is_active
        sp.save(update_fields=["is_active"])
    return JsonResponse({"ok": True})


# --- Guests ---


@require_GET
def api_manage_guests(request):
    user = require_manager(request)
    if not user:
        return _auth_err()
    sections = []
    for gs in GuestSection.objects.all().order_by("sort_order", "id"):
        guests = list(
            Guest.objects.filter(section=gs)
            .order_by("sort_order", "id")
            .values("id", "section_id", "name", "role", "photo", "is_active", "sort_order")
        )
        sections.append(
            {
                "id": gs.id,
                "title": gs.title,
                "subtitle": gs.subtitle,
                "sort_order": gs.sort_order,
                "is_active": gs.is_active,
                "guests": guests,
            }
        )
    return JsonResponse({"sections": sections})


@csrf_exempt
@require_http_methods(["GET", "POST", "PUT", "DELETE"])
def api_manage_guest_section(request, sec_id: Optional[int] = None):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "DELETE":
        if sec_id:
            GuestSection.objects.filter(id=sec_id).delete()
        return JsonResponse({"ok": True})

    if request.method == "GET":
        row = GuestSection.objects.filter(id=sec_id).first() if sec_id else None
        if sec_id and not row:
            return JsonResponse({"detail": "Section not found"}, status=404)
        sec = {"id": row.id, "title": row.title, "subtitle": row.subtitle, "sort_order": row.sort_order, "is_active": row.is_active} if row else {"id": None, "title": "", "subtitle": "", "sort_order": 0, "is_active": 1}
        return JsonResponse({"section": sec})

    data = parse_payload(request)
    title = str(data.get("title", "")).strip()
    subtitle = str(data.get("subtitle", "")).strip()
    order = _as_int(data.get("sort_order", data.get("order")), 0)
    is_active = _as_bool_int(data.get("is_active", 1))
    if sec_id:
        GuestSection.objects.filter(id=sec_id).update(title=title, subtitle=subtitle, sort_order=order, is_active=is_active)
        msg = "Guest section updated."
    elif title:
        GuestSection.objects.create(title=title, subtitle=subtitle, sort_order=order, is_active=is_active)
        msg = f"Section '{title}' added."
    else:
        return JsonResponse({"ok": False, "error": "Title is required."}, status=400)
    return JsonResponse({"ok": True, "message": msg})


@csrf_exempt
@require_http_methods(["GET", "POST", "PUT", "DELETE"])
def api_manage_guest_item(request, guest_id: Optional[int] = None):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "DELETE":
        if guest_id:
            Guest.objects.filter(id=guest_id).delete()
        return JsonResponse({"ok": True})

    sections = list(GuestSection.objects.all().order_by("sort_order", "id").values("id", "title"))
    if request.method == "GET":
        sec_param = request.GET.get("section") or ""
        default_sec = int(sec_param) if sec_param.isdigit() else (sections[0]["id"] if sections else None)
        guest = {
            "id": None,
            "section_id": default_sec,
            "name": "",
            "role": "",
            "bio": "",
            "photo": "",
            "links": [],
            "is_active": 1,
            "sort_order": 0,
        }
        if guest_id:
            row = Guest.objects.filter(id=guest_id).first()
            if row:
                try:
                    links = json.loads(row.links_json or "[]")
                except Exception:
                    links = []
                guest = {
                    "id": row.id,
                    "section_id": row.section_id,
                    "name": row.name,
                    "role": row.role,
                    "bio": row.bio,
                    "photo": row.photo,
                    "links": links,
                    "is_active": row.is_active,
                    "sort_order": row.sort_order,
                }
        return JsonResponse({"guest": guest, "sections": sections})

    data = parse_payload(request)
    section_id = _as_int(data.get("section_id"), 1)
    name = str(data.get("name", "")).strip()
    role = str(data.get("role", "")).strip()
    bio = str(data.get("bio", "")).strip()
    order = _as_int(data.get("sort_order", data.get("order")), 0)
    is_active = _as_bool_int(data.get("is_active", 1))
    photo_file = request.FILES.get("photo")

    raw_links = data.get("links")
    links = []
    if isinstance(raw_links, str):
        try:
            raw_links = json.loads(raw_links)
        except Exception:
            raw_links = []
    if isinstance(raw_links, list):
        for lk in raw_links:
            lbl = str(lk.get("label", "")).strip()
            url = str(lk.get("url", "")).strip()
            if lbl and url:
                links.append({"label": lbl, "url": url})

    photo_url = ""
    if photo_file:
        photo_url = save_uploaded_file(photo_file, prefix="guest_")
    elif guest_id:
        old = Guest.objects.filter(id=guest_id).first()
        photo_url = old.photo if old else ""

    if guest_id:
        Guest.objects.filter(id=guest_id).update(
            section_id=section_id, name=name, role=role, bio=bio, photo=photo_url,
            links_json=json.dumps(links), sort_order=order, is_active=is_active,
        )
    else:
        Guest.objects.create(
            section_id=section_id, name=name, role=role, bio=bio, photo=photo_url,
            links_json=json.dumps(links), sort_order=order, is_active=is_active,
        )
    return JsonResponse({"ok": True, "message": "Guest saved."})


@csrf_exempt
@require_http_methods(["POST"])
def api_manage_guest_toggle(request, guest_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    g = Guest.objects.filter(id=guest_id).first()
    if g:
        g.is_active = 1 - g.is_active
        g.save(update_fields=["is_active"])
    return JsonResponse({"ok": True})


# --- Club Partners ---


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_club_partners(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "POST":
        data = parse_payload(request)
        if data.get("form_type") == "save_whatsapp":
            set_site_setting("club_partner_whatsapp_url", str(data.get("whatsapp_group_url", "")).strip())
        return JsonResponse({"ok": True, "message": "WhatsApp group link updated."})

    rows = list(ClubPartner.objects.all().order_by("-id"))
    if request.GET.get("export") == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["ID", "Club Name", "University", "Representative", "Email", "Phone", "Approved", "Created At"])
        for p in rows:
            writer.writerow([p.id, p.club_name, p.university_name, p.representative_name, p.email, p.phone, bool(p.is_approved), p.created_at])
        resp = HttpResponse(buf.getvalue(), content_type="text/csv")
        resp["Content-Disposition"] = "attachment; filename=club_partners.csv"
        return resp

    partners = [
        {
            "id": p.id,
            "club_name": p.club_name,
            "university_name": p.university_name,
            "representative_name": p.representative_name,
            "email": p.email,
            "phone": p.phone,
            "logo": p.logo,
            "is_approved": p.is_approved,
            "created_display": format_dt_display(p.created_at),
        }
        for p in rows
    ]
    return JsonResponse({"partners": partners, "whatsapp_url": get_site_setting("club_partner_whatsapp_url")})


@csrf_exempt
@require_http_methods(["POST", "DELETE"])
def api_manage_club_partner_action(request, cp_id: int, action: str = ""):
    user = require_manager(request)
    if not user:
        return _auth_err()
    if request.method == "DELETE" or action == "delete":
        ClubPartner.objects.filter(id=cp_id).delete()
    else:
        cp = ClubPartner.objects.filter(id=cp_id).first()
        if cp:
            cp.is_approved = 1 - cp.is_approved
            cp.save(update_fields=["is_approved"])
    return JsonResponse({"ok": True})


# --- Schedule & Notices ---


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_updates(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "POST":
        data = parse_payload(request)
        ftype = data.get("form_type")
        if ftype == "announcement":
            Announcement.objects.create(
                title=str(data.get("title", data.get("ann-title", ""))).strip(),
                body=str(data.get("body", data.get("ann-body", ""))).strip(),
                priority=str(data.get("priority", data.get("ann-priority", "info"))).strip() or "info",
                is_published=_as_bool_int(data.get("is_published", data.get("ann-is_published", 1))),
            )
            return JsonResponse({"ok": True, "message": "Announcement published."})
        if ftype == "schedule":
            cid = str(data.get("contest_id", data.get("sch-contest", "")) or "").strip()
            ScheduleSlot.objects.create(
                day=str(data.get("day", data.get("sch-day", "day_1"))).strip() or "day_1",
                start_time=str(data.get("start_time", data.get("sch-start_time", ""))).strip(),
                end_time=str(data.get("end_time", data.get("sch-end_time", ""))).strip(),
                title=str(data.get("title", data.get("sch-title", ""))).strip(),
                location=str(data.get("location", data.get("sch-location", ""))).strip(),
                contest_id=int(cid) if cid.isdigit() else None,
                speaker_or_lead=str(data.get("speaker_or_lead", data.get("sch-speaker_or_lead", ""))).strip(),
                is_highlight=_as_bool_int(data.get("is_highlight", data.get("sch-is_highlight", 0))),
                sort_order=_as_int(data.get("sort_order", data.get("sch-order")), 0),
            )
            return JsonResponse({"ok": True, "message": "Schedule slot added."})
        return JsonResponse({"ok": True, "message": "Updated."})

    announcements = [
        {
            "id": a.id,
            "title": a.title,
            "body": a.body,
            "priority": a.priority,
            "is_published": a.is_published,
            "created_display": format_dt_display(a.created_at),
        }
        for a in Announcement.objects.all().order_by("-id")
    ]
    slots = [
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
            "sort_order": s.sort_order,
        }
        for s in ScheduleSlot.objects.select_related("contest").order_by("day", "sort_order", "id")
    ]
    return JsonResponse({"contests": get_contests_with_counts(active_only=False), "announcements": announcements, "slots": slots})


@csrf_exempt
@require_http_methods(["POST", "PUT", "DELETE"])
def api_manage_announcement_delete(request, ann_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    if request.method == "DELETE":
        Announcement.objects.filter(id=ann_id).delete()
        return JsonResponse({"ok": True, "message": "Announcement removed."})
    data = parse_payload(request)
    row = Announcement.objects.filter(id=ann_id).first()
    if not row:
        return JsonResponse({"detail": "Announcement not found"}, status=404)
    if data.get("action") == "toggle":
        row.is_published = 1 - row.is_published
        row.save(update_fields=["is_published"])
        return JsonResponse({"ok": True, "is_published": row.is_published})
    if data.get("action") == "delete":
        row.delete()
        return JsonResponse({"ok": True, "message": "Announcement removed."})
    if "title" in data:
        row.title = str(data.get("title", "")).strip()
    if "body" in data:
        row.body = str(data.get("body", "")).strip()
    if "priority" in data:
        row.priority = str(data.get("priority", "info")).strip() or "info"
    if "is_published" in data:
        row.is_published = _as_bool_int(data.get("is_published"))
    row.save()
    return JsonResponse({"ok": True, "message": "Announcement updated."})


@csrf_exempt
@require_http_methods(["POST", "PUT", "DELETE"])
def api_manage_schedule_delete(request, slot_id: int):
    user = require_manager(request)
    if not user:
        return _auth_err()
    if request.method == "DELETE":
        ScheduleSlot.objects.filter(id=slot_id).delete()
        return JsonResponse({"ok": True, "message": "Schedule slot removed."})
    data = parse_payload(request)
    row = ScheduleSlot.objects.filter(id=slot_id).first()
    if not row:
        return JsonResponse({"detail": "Schedule slot not found"}, status=404)
    if data.get("action") == "toggle":
        row.is_highlight = 1 - row.is_highlight
        row.save(update_fields=["is_highlight"])
        return JsonResponse({"ok": True, "is_highlight": row.is_highlight})
    if data.get("action") == "delete":
        row.delete()
        return JsonResponse({"ok": True, "message": "Schedule slot removed."})
    if "day" in data:
        row.day = str(data.get("day", "day_1")).strip() or "day_1"
    if "start_time" in data:
        row.start_time = str(data.get("start_time", "")).strip()
    if "end_time" in data:
        row.end_time = str(data.get("end_time", "")).strip()
    if "title" in data:
        row.title = str(data.get("title", "")).strip()
    if "location" in data:
        row.location = str(data.get("location", "")).strip()
    if "contest_id" in data:
        cid = str(data.get("contest_id") or "").strip()
        row.contest_id = int(cid) if cid.isdigit() else None
    if "speaker_or_lead" in data:
        row.speaker_or_lead = str(data.get("speaker_or_lead", "")).strip()
    if "is_highlight" in data:
        row.is_highlight = _as_bool_int(data.get("is_highlight"))
    if "sort_order" in data:
        row.sort_order = _as_int(data.get("sort_order"), 0)
    row.save()
    return JsonResponse({"ok": True, "message": "Schedule slot updated."})


# --- Payment Infos ---


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_payment_infos(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "POST":
        return api_manage_payment_info_item(request, pi_id=None)

    pis = list(PaymentInfo.objects.all().order_by("id"))
    links = PaymentInfoContest.objects.select_related("contest").order_by("contest__sort_order", "contest__id")
    seg_map: Dict[int, List[str]] = {}
    for lk in links:
        seg_map.setdefault(lk.payment_info_id, []).append(lk.contest.title)

    out = [
        {
            "id": p.id,
            "method": p.method,
            "number": p.number,
            "description": p.description,
            "is_active": p.is_active,
            "segments": seg_map.get(p.id, []),
        }
        for p in pis
    ]
    return JsonResponse({"payment_infos": out})


@csrf_exempt
@require_http_methods(["GET", "POST", "PUT", "DELETE"])
def api_manage_payment_info_item(request, pi_id: Optional[int] = None):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "DELETE":
        if pi_id:
            PaymentInfo.objects.filter(id=pi_id).delete()
        return JsonResponse({"ok": True})

    if request.method == "GET":
        pi = {"id": None, "method": "", "number": "", "description": "", "is_active": 1}
        selected_cids: List[int] = []
        if pi_id:
            row = PaymentInfo.objects.filter(id=pi_id).first()
            if row:
                pi = {"id": row.id, "method": row.method, "number": row.number, "description": row.description, "is_active": row.is_active}
                selected_cids = list(PaymentInfoContest.objects.filter(payment_info_id=pi_id).values_list("contest_id", flat=True))
        return JsonResponse({"pi": pi, "contests": get_contests_with_counts(active_only=False), "selected_cids": selected_cids})

    data = parse_payload(request)
    method = str(data.get("method", "")).strip()
    number = str(data.get("number", "")).strip()
    description = str(data.get("description", "")).strip()
    is_active = _as_bool_int(data.get("is_active", 1))
    raw_cids = data.get("contests") if isinstance(data.get("contests"), list) else []
    cids = [int(x) for x in raw_cids if str(x).isdigit()]

    if pi_id:
        PaymentInfo.objects.filter(id=pi_id).update(method=method, number=number, description=description, is_active=is_active)
        target_id = pi_id
    else:
        obj = PaymentInfo.objects.create(method=method, number=number, description=description, is_active=is_active)
        target_id = obj.id

    PaymentInfoContest.objects.filter(payment_info_id=target_id).delete()
    for cid in cids:
        PaymentInfoContest.objects.create(payment_info_id=target_id, contest_id=cid)
    return JsonResponse({"ok": True, "message": "Payment info saved."})


# --- Support Infos ---


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_support_infos(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "POST":
        return api_manage_support_info_item(request, si_id=None)

    sis = list(SupportInfo.objects.all().order_by("id"))
    links = SupportInfoContest.objects.select_related("contest").order_by("contest__sort_order", "contest__id")
    seg_map: Dict[int, List[str]] = {}
    for lk in links:
        seg_map.setdefault(lk.support_info_id, []).append(lk.contest.title)

    out = [
        {
            "id": s.id,
            "name": s.name,
            "phone": s.phone,
            "email": s.email,
            "is_active": s.is_active,
            "segments": seg_map.get(s.id, []),
        }
        for s in sis
    ]
    return JsonResponse({"support_infos": out})


@csrf_exempt
@require_http_methods(["GET", "POST", "PUT", "DELETE"])
def api_manage_support_info_item(request, si_id: Optional[int] = None):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "DELETE":
        if si_id:
            SupportInfo.objects.filter(id=si_id).delete()
        return JsonResponse({"ok": True})

    if request.method == "GET":
        si = {"id": None, "name": "", "phone": "", "email": "", "is_active": 1}
        selected_cids: List[int] = []
        if si_id:
            row = SupportInfo.objects.filter(id=si_id).first()
            if row:
                si = {"id": row.id, "name": row.name, "phone": row.phone, "email": row.email, "is_active": row.is_active}
                selected_cids = list(SupportInfoContest.objects.filter(support_info_id=si_id).values_list("contest_id", flat=True))
        return JsonResponse({"si": si, "contests": get_contests_with_counts(active_only=False), "selected_cids": selected_cids})

    data = parse_payload(request)
    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()
    email = str(data.get("email", "")).strip()
    is_active = _as_bool_int(data.get("is_active", 1))
    raw_cids = data.get("contests") if isinstance(data.get("contests"), list) else []
    cids = [int(x) for x in raw_cids if str(x).isdigit()]

    if si_id:
        SupportInfo.objects.filter(id=si_id).update(name=name, phone=phone, email=email, is_active=is_active)
        target_id = si_id
    else:
        obj = SupportInfo.objects.create(name=name, phone=phone, email=email, is_active=is_active)
        target_id = obj.id

    SupportInfoContest.objects.filter(support_info_id=target_id).delete()
    for cid in cids:
        SupportInfoContest.objects.create(support_info_id=target_id, contest_id=cid)
    return JsonResponse({"ok": True, "message": "Support contact saved."})


# --- Antiquity Archive ---


def _serialize_antiquity(row: Antiquity) -> Dict[str, Any]:
    try:
        imgs = json.loads(row.images_json or "[]")
        if not isinstance(imgs, list):
            imgs = []
    except Exception:
        imgs = []
    return {
        "id": row.id,
        "title": row.title,
        "description": row.description,
        "images": imgs,
        "sort_order": row.sort_order,
    }


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_antiquities(request):
    user = require_manager(request)
    if not user:
        return _auth_err()
    if request.method == "POST":
        return api_manage_antiquity_item(request, ant_id=None)
    items = [_serialize_antiquity(a) for a in Antiquity.objects.all().order_by("sort_order", "id")]
    return JsonResponse({"antiquities": items})


@csrf_exempt
@require_http_methods(["GET", "POST", "PUT", "DELETE"])
def api_manage_antiquity_item(request, ant_id: Optional[int] = None):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "DELETE":
        if ant_id:
            Antiquity.objects.filter(id=ant_id).delete()
        return JsonResponse({"ok": True, "message": "Antiquity entry deleted."})

    if request.method == "GET":
        if ant_id:
            row = Antiquity.objects.filter(id=ant_id).first()
            if not row:
                return JsonResponse({"detail": "Antiquity entry not found"}, status=404)
            return JsonResponse({"antiquity": _serialize_antiquity(row)})
        return JsonResponse({"antiquity": {"id": None, "title": "", "description": "", "images": [], "sort_order": 0}})

    data = parse_payload(request)
    title = str(data.get("title", "")).strip()
    if not title:
        return JsonResponse({"ok": False, "error": "Title is required."}, status=400)
    description = str(data.get("description", "")).strip()
    sort_order = _as_int(data.get("sort_order"), 0)

    raw_imgs = data.get("images")
    if isinstance(raw_imgs, str):
        try:
            raw_imgs = json.loads(raw_imgs)
        except Exception:
            raw_imgs = [line.strip() for line in raw_imgs.splitlines() if line.strip()]
    imgs = [str(u).strip() for u in raw_imgs if str(u).strip()] if isinstance(raw_imgs, list) else []

    for f in request.FILES.getlist("new_images"):
        imgs.append(save_uploaded_file(f, prefix="antiquity_"))

    if ant_id:
        row = Antiquity.objects.filter(id=ant_id).first()
        if not row:
            return JsonResponse({"detail": "Antiquity entry not found"}, status=404)
        row.title = title
        row.description = description
        row.images_json = json.dumps(imgs)
        row.sort_order = sort_order
        row.save()
        return JsonResponse({"ok": True, "antiquity": _serialize_antiquity(row), "message": "Archive entry updated."})

    obj = Antiquity.objects.create(
        title=title,
        description=description,
        images_json=json.dumps(imgs),
        sort_order=sort_order,
    )
    return JsonResponse({"ok": True, "id": obj.id, "antiquity": _serialize_antiquity(obj), "message": "Archive entry created."}, status=201)


# --- Site Settings, Asset Uploads & Admin Security ---


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_manage_site_settings(request):
    user = require_manager(request)
    if not user:
        return _auth_err()

    if request.method == "POST":
        data = parse_payload(request)
        updated = save_site_config(data)
        return JsonResponse({"ok": True, "site_config": updated, "message": "Site settings saved."})

    sponsor_section_titles = list(
        SponsorSection.objects.filter(is_active=1).order_by("sort_order", "id").values_list("title", flat=True)
    )
    return JsonResponse(
        {
            "site_config": get_site_config(),
            "defaults": SITE_CONFIG_DEFAULTS,
            "sponsor_section_titles": sponsor_section_titles,
        }
    )


@csrf_exempt
@require_http_methods(["POST"])
def api_manage_upload(request):
    user = require_manager(request)
    if not user:
        return _auth_err()
    f = request.FILES.get("file") or request.FILES.get("image")
    if not f:
        return JsonResponse({"ok": False, "error": "No file provided."}, status=400)
    prefix = "".join(ch for ch in str(request.POST.get("prefix", "asset_")) if ch.isalnum() or ch == "_")[:24] or "asset_"
    url = save_uploaded_file(f, prefix=prefix)
    return JsonResponse({"ok": True, "url": url})


@csrf_exempt
@require_http_methods(["POST"])
def api_manage_change_password(request):
    user = require_manager(request)
    if not user:
        return _auth_err()
    data = parse_payload(request)
    curr = str(data.get("current_password", ""))
    nxt = str(data.get("new_password", ""))
    conf = str(data.get("confirm_password", ""))
    if not curr or not nxt:
        return JsonResponse({"ok": False, "error": "All password fields are required."}, status=400)
    if nxt != conf:
        return JsonResponse({"ok": False, "error": "New password and confirmation do not match."}, status=400)
    if len(nxt) < 6:
        return JsonResponse({"ok": False, "error": "New password must be at least 6 characters."}, status=400)
    row = FestUser.objects.filter(id=user["user_id"]).first()
    if not row or not verify_password(curr, row.password_hash):
        return JsonResponse({"ok": False, "error": "Current password is incorrect."}, status=400)
    row.password_hash = hash_password(nxt)
    row.save(update_fields=["password_hash"])
    return JsonResponse({"ok": True, "message": "Password updated successfully."})
