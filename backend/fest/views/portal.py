import json
from typing import Any, Dict

from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from ..auth_utils import (
    SESSION_COOKIE,
    create_session_token,
    get_session_user,
    hash_password,
    set_session_cookie,
    verify_password,
)
from ..helpers import calc_exam_duration_minutes, enrich_contest, format_dt_display
from ..models import Contest, ExamAttempt, ExamConfig, ExamQuestion, FestUser, Registration
from ..seed import DEFAULT_EXAM_RULES
from . import parse_payload


@csrf_exempt
@require_http_methods(["POST"])
def api_login(request):
    data = parse_payload(request)
    tracking_code = str(data.get("tracking_code", "")).strip()
    role = str(data.get("role", "")).strip() or "participant"
    password = str(data.get("password", ""))

    user = FestUser.objects.filter(username__iexact=tracking_code, role=role).first()
    if not user and role == "participant":
        reg = Registration.objects.filter(tracking_code__iexact=tracking_code).first()
        if reg:
            if not FestUser.objects.filter(username=reg.tracking_code).exists():
                FestUser.objects.create(
                    username=reg.tracking_code,
                    password_hash=hash_password(reg.tracking_code),
                    role="participant",
                    full_name=reg.leader_name,
                )
            user = FestUser.objects.filter(username=reg.tracking_code).first()

    if not user or not verify_password(password, user.password_hash):
        return JsonResponse({"ok": False, "error": "Invalid credentials for the selected role."}, status=401)

    payload = {
        "user_id": user.id,
        "username": user.username,
        "role": user.role,
        "full_name": user.full_name or user.username,
    }
    token = create_session_token(payload)
    dest = "/fest-manage/" if user.role in ("manager", "teachers") else "/portal/"
    resp = JsonResponse({"ok": True, "user": payload, "redirect_to": dest})
    set_session_cookie(resp, token)
    return resp


@csrf_exempt
@require_http_methods(["POST", "GET"])
def api_logout(request):
    resp = JsonResponse({"ok": True})
    resp.delete_cookie(SESSION_COOKIE, path="/")
    return resp


@require_GET
def api_portal(request):
    user = get_session_user(request)
    if not user:
        return JsonResponse({"detail": "Authentication required"}, status=401)
    if user.get("role") in ("manager", "teachers"):
        return JsonResponse({"redirect_to": "/fest-manage/"}, status=200)

    row = Registration.objects.select_related("contest").filter(tracking_code__iexact=user["username"]).first()
    reg = None
    members = []
    exam_cfg = None
    q_count = 0
    attempt = None

    if row:
        reg = {
            "id": row.id,
            "tracking_code": row.tracking_code,
            "contest_id": row.contest_id,
            "contest_title": row.contest.title,
            "contest_slug": row.contest.slug,
            "contest_venue": row.contest.venue,
            "contest_event_date": row.contest.event_date,
            "contest_fee": row.contest.registration_fee,
            "team_name": row.team_name,
            "leader_name": row.leader_name,
            "institution": row.institution,
            "department": row.department,
            "member_count": row.member_count,
            "payment_method": row.payment_method,
            "fee_amount": row.fee_amount,
            "status": row.status,
            "admin_note": row.admin_note,
            "created_display": format_dt_display(row.created_at),
        }
        try:
            members = json.loads(row.members_json or "[]")
        except Exception:
            members = []

        ec = ExamConfig.objects.filter(contest=row.contest).first()
        if ec:
            exam_cfg = {
                "contest_id": ec.contest_id,
                "start_time": ec.start_time,
                "end_time": ec.end_time,
                "is_published": ec.is_published,
                "answers_published": ec.answers_published,
            }
        q_count = ExamQuestion.objects.filter(contest=row.contest).count()
        att = ExamAttempt.objects.filter(contest=row.contest, registration=row).order_by("-id").first()
        if att:
            attempt = {
                "id": att.id,
                "score": att.score,
                "total_marks": att.total_marks,
                "is_locked": att.is_locked,
                "lock_reason": att.lock_reason,
                "started_at": att.started_at,
                "submitted_at": att.submitted_at,
            }

    return JsonResponse(
        {
            "user": user,
            "reg": reg,
            "members": members,
            "exam_cfg": exam_cfg,
            "q_count": q_count,
            "attempt": attempt,
        }
    )


@csrf_exempt
@require_http_methods(["POST"])
def api_portal_change_password(request):
    user = get_session_user(request)
    if not user:
        return JsonResponse({"detail": "Authentication required"}, status=401)
    data = parse_payload(request)
    new_pw = str(data.get("new_password", "")).strip()
    if len(new_pw) < 4:
        return JsonResponse({"ok": False, "error": "Password must be at least 4 characters."}, status=400)
    FestUser.objects.filter(id=user["user_id"]).update(password_hash=hash_password(new_pw))
    return JsonResponse({"ok": True, "message": "Password updated successfully."})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_portal_exam(request, contest_id: int):
    user = get_session_user(request)
    if not user:
        return JsonResponse({"detail": "Authentication required"}, status=401)

    reg = Registration.objects.filter(tracking_code__iexact=user["username"], contest_id=contest_id).first()
    if not reg:
        return JsonResponse({"detail": "No registration found for this segment."}, status=403)

    c_obj = Contest.objects.filter(id=contest_id).first()
    if not c_obj:
        return JsonResponse({"detail": "Segment not found"}, status=404)

    questions = list(ExamQuestion.objects.filter(contest=c_obj).order_by("sort_order", "id"))
    att = ExamAttempt.objects.filter(contest=c_obj, registration=reg).order_by("-id").first()

    if request.method == "POST":
        data = parse_payload(request)
        if not att:
            total_marks = sum(q.marks for q in questions)
            att = ExamAttempt.objects.create(
                contest=c_obj,
                registration=reg,
                tracking_code=reg.tracking_code,
                total_marks=total_marks,
            )
        if att.is_locked or att.submitted_at:
            return JsonResponse({"ok": True, "already_closed": True})

        answers: Dict[str, str] = {}
        score = 0
        total_marks = 0
        raw_answers = data.get("answers")
        for q in questions:
            total_marks += q.marks
            ans_raw = raw_answers.get(str(q.id), "") if isinstance(raw_answers, dict) else data.get(f"q_{q.id}", "")
            ans = str(ans_raw).strip().upper()
            if ans in ("A", "B", "C", "D"):
                answers[str(q.id)] = ans
                if ans == q.correct_option:
                    score += q.marks

        att.answers_json = json.dumps(answers)
        att.score = score
        att.total_marks = total_marks
        att.submitted_at = timezone.now().strftime("%Y-%m-%d %H:%M:%S")
        att.save()
        return JsonResponse({"ok": True, "message": "Exam answers submitted successfully.", "score": score, "total_marks": total_marks})

    cfg_row = ExamConfig.objects.filter(contest=c_obj).first()
    cfg = (
        {
            "start_time": cfg_row.start_time,
            "end_time": cfg_row.end_time,
            "is_published": cfg_row.is_published,
            "answers_published": cfg_row.answers_published,
            "tab_switch_warning": cfg_row.tab_switch_warning,
            "exam_rules_json": cfg_row.exam_rules_json,
        }
        if cfg_row
        else {
            "is_published": 0,
            "answers_published": 0,
            "tab_switch_warning": "",
            "exam_rules_json": "[]",
            "start_time": "",
            "end_time": "",
        }
    )
    try:
        exam_rules = json.loads(cfg.get("exam_rules_json") or "[]")
    except Exception:
        exam_rules = DEFAULT_EXAM_RULES

    if request.GET.get("start") == "1" and not att and cfg.get("is_published") and questions:
        total_marks = sum(q.marks for q in questions)
        att = ExamAttempt.objects.create(
            contest=c_obj,
            registration=reg,
            tracking_code=reg.tracking_code,
            total_marks=total_marks,
        )

    attempt = None
    selected_answers: Dict[str, Any] = {}
    if att:
        attempt = {
            "id": att.id,
            "score": att.score,
            "total_marks": att.total_marks,
            "is_locked": att.is_locked,
            "lock_reason": att.lock_reason,
            "started_at": att.started_at,
            "submitted_at": att.submitted_at,
        }
        try:
            selected_answers = json.loads(att.answers_json or "{}")
        except Exception:
            selected_answers = {}

    show_answers = bool(attempt and attempt["submitted_at"] and cfg.get("answers_published"))
    q_list = []
    for q in questions:
        qd: Dict[str, Any] = {
            "id": q.id,
            "question_text": q.question_text,
            "question_image": q.question_image,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "marks": q.marks,
        }
        if show_answers:
            qd["correct_option"] = q.correct_option
        q_list.append(qd)

    return JsonResponse(
        {
            "contest": enrich_contest(c_obj),
            "cfg": cfg,
            "exam_rules": exam_rules,
            "questions": q_list,
            "attempt": attempt,
            "selected_answers": selected_answers,
            "duration_mins": calc_exam_duration_minutes(cfg.get("start_time", ""), cfg.get("end_time", "")),
            "reg": {
                "id": reg.id,
                "tracking_code": reg.tracking_code,
                "team_name": reg.team_name,
            },
        }
    )


@csrf_exempt
@require_http_methods(["POST"])
def api_portal_exam_lock(request, contest_id: int):
    user = get_session_user(request)
    if not user:
        return JsonResponse({"ok": False}, status=401)
    data = parse_payload(request)
    reason = str(data.get("reason") or "Tab switch / window focus loss detected")
    reg = Registration.objects.filter(tracking_code__iexact=user["username"], contest_id=contest_id).first()
    if reg:
        ExamAttempt.objects.filter(contest_id=contest_id, registration=reg, submitted_at="").update(
            is_locked=1,
            lock_reason=reason,
        )
    return JsonResponse({"ok": True})
