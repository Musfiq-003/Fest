from django.db import models
from django.utils import timezone


def now_str():
    return timezone.now().strftime("%Y-%m-%d %H:%M:%S")


class FestUser(models.Model):
    id = models.AutoField(primary_key=True)
    username = models.CharField(max_length=255, unique=True)
    password_hash = models.CharField(max_length=255)
    role = models.CharField(max_length=50, default="participant")
    full_name = models.CharField(max_length=255, default="", blank=True)
    created_at = models.CharField(max_length=64, default=now_str)

    class Meta:
        db_table = "users"


class Contest(models.Model):
    id = models.AutoField(primary_key=True)
    slug = models.CharField(max_length=255, unique=True)
    category = models.CharField(max_length=100)
    title = models.CharField(max_length=255)
    badge_label = models.CharField(max_length=255, default="", blank=True)
    tagline = models.TextField(default="", blank=True)
    description = models.TextField(default="", blank=True)
    rules_book_url = models.TextField(default="", blank=True)
    eligibility = models.TextField(default="Open to all university & college students")
    team_size_min = models.IntegerField(default=1)
    team_size_max = models.IntegerField(default=1)
    registration_fee = models.IntegerField(default=0)
    fee_display = models.CharField(max_length=255, default="", blank=True)
    prize_pool = models.IntegerField(default=0)
    max_slots = models.IntegerField(null=True, blank=True)
    registration_deadline = models.CharField(max_length=64, default="", blank=True)
    venue = models.CharField(max_length=255, default="Dhaka International University")
    event_date = models.CharField(max_length=255, default="23-24 January, 2027")
    is_registration_open = models.IntegerField(default=1)
    is_tshirt = models.IntegerField(default=1)
    fixed_university = models.IntegerField(default=0)
    is_hackathon = models.IntegerField(default=0)
    skip_payment = models.IntegerField(default=0)
    is_fixed = models.IntegerField(default=0)
    is_featured = models.IntegerField(default=1)
    is_active = models.IntegerField(default=1)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "contests"


class ContestPrize(models.Model):
    id = models.AutoField(primary_key=True)
    contest = models.ForeignKey(Contest, db_column="contest_id", on_delete=models.CASCADE, related_name="prizes")
    prize_name = models.CharField(max_length=255)
    prize_amount = models.CharField(max_length=255)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "contest_prizes"


class ContestRule(models.Model):
    id = models.AutoField(primary_key=True)
    contest = models.ForeignKey(Contest, db_column="contest_id", on_delete=models.CASCADE, related_name="rules")
    rule_title = models.CharField(max_length=255)
    rule_description = models.TextField()
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "contest_rules"


class ExamConfig(models.Model):
    contest = models.OneToOneField(Contest, primary_key=True, db_column="contest_id", on_delete=models.CASCADE, related_name="exam_config")
    start_time = models.CharField(max_length=64, default="", blank=True)
    end_time = models.CharField(max_length=64, default="", blank=True)
    is_published = models.IntegerField(default=1)
    answers_published = models.IntegerField(default=0)
    tab_switch_warning = models.TextField(default="Switching tabs or leaving the exam window is not allowed during the exam!")
    exam_rules_json = models.TextField(default="[]")

    class Meta:
        db_table = "exam_configs"


class ExamQuestion(models.Model):
    id = models.AutoField(primary_key=True)
    contest = models.ForeignKey(Contest, db_column="contest_id", on_delete=models.CASCADE, related_name="questions")
    question_text = models.TextField()
    question_image = models.TextField(default="", blank=True)
    option_a = models.TextField()
    option_b = models.TextField()
    option_c = models.TextField()
    option_d = models.TextField()
    correct_option = models.CharField(max_length=4, default="A")
    marks = models.IntegerField(default=1)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "exam_questions"


class Registration(models.Model):
    id = models.AutoField(primary_key=True)
    tracking_code = models.CharField(max_length=64, unique=True)
    contest = models.ForeignKey(Contest, db_column="contest_id", on_delete=models.CASCADE, related_name="registrations")
    team_name = models.CharField(max_length=255, default="", blank=True)
    leader_name = models.CharField(max_length=255)
    leader_email = models.CharField(max_length=255)
    leader_phone = models.CharField(max_length=64)
    leader_student_id = models.CharField(max_length=128)
    institution = models.CharField(max_length=255)
    department = models.CharField(max_length=255)
    leader_tshirt_size = models.CharField(max_length=16, default="", blank=True)
    members_json = models.TextField(default="[]")
    member_count = models.IntegerField(default=1)
    idea = models.TextField(default="", blank=True)
    payment_method = models.CharField(max_length=64, default="free")
    transaction_id = models.CharField(max_length=255, default="", blank=True)
    fee_amount = models.IntegerField(default=0)
    status = models.CharField(max_length=64, default="pending")
    admin_note = models.TextField(default="", blank=True)
    created_at = models.CharField(max_length=64, default=now_str)

    class Meta:
        db_table = "registrations"


class ExamAttempt(models.Model):
    id = models.AutoField(primary_key=True)
    contest = models.ForeignKey(Contest, db_column="contest_id", on_delete=models.CASCADE, related_name="attempts")
    registration = models.ForeignKey(Registration, db_column="registration_id", on_delete=models.CASCADE, related_name="attempts")
    tracking_code = models.CharField(max_length=64)
    answers_json = models.TextField(default="{}")
    score = models.IntegerField(default=0)
    total_marks = models.IntegerField(default=0)
    is_locked = models.IntegerField(default=0)
    lock_reason = models.TextField(default="", blank=True)
    started_at = models.CharField(max_length=64, default=now_str)
    submitted_at = models.CharField(max_length=64, default="", blank=True)

    class Meta:
        db_table = "exam_attempts"


class PaymentInfo(models.Model):
    id = models.AutoField(primary_key=True)
    method = models.CharField(max_length=100)
    number = models.CharField(max_length=100)
    description = models.TextField(default="", blank=True)
    is_active = models.IntegerField(default=1)
    created_at = models.CharField(max_length=64, default=now_str)

    class Meta:
        db_table = "payment_infos"


class PaymentInfoContest(models.Model):
    pk = models.CompositePrimaryKey("payment_info", "contest")
    payment_info = models.ForeignKey(PaymentInfo, db_column="payment_info_id", on_delete=models.CASCADE)
    contest = models.ForeignKey(Contest, db_column="contest_id", on_delete=models.CASCADE)

    class Meta:
        db_table = "payment_info_contests"


class SupportInfo(models.Model):
    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=100)
    email = models.CharField(max_length=255)
    is_active = models.IntegerField(default=1)

    class Meta:
        db_table = "support_infos"


class SupportInfoContest(models.Model):
    pk = models.CompositePrimaryKey("support_info", "contest")
    support_info = models.ForeignKey(SupportInfo, db_column="support_info_id", on_delete=models.CASCADE)
    contest = models.ForeignKey(Contest, db_column="contest_id", on_delete=models.CASCADE)

    class Meta:
        db_table = "support_info_contests"


class GuestSection(models.Model):
    id = models.AutoField(primary_key=True)
    title = models.CharField(max_length=255)
    subtitle = models.TextField(default="", blank=True)
    sort_order = models.IntegerField(default=0)
    is_active = models.IntegerField(default=1)

    class Meta:
        db_table = "guest_sections"


class Guest(models.Model):
    id = models.AutoField(primary_key=True)
    section = models.ForeignKey(GuestSection, db_column="section_id", on_delete=models.CASCADE, related_name="guests")
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=255, default="", blank=True)
    bio = models.TextField(default="", blank=True)
    photo = models.TextField(default="", blank=True)
    links_json = models.TextField(default="[]")
    is_active = models.IntegerField(default=1)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "guests"


class SponsorSection(models.Model):
    id = models.AutoField(primary_key=True)
    title = models.CharField(max_length=255)
    sort_order = models.IntegerField(default=0)
    is_active = models.IntegerField(default=1)

    class Meta:
        db_table = "sponsor_sections"


class Sponsor(models.Model):
    id = models.AutoField(primary_key=True)
    section = models.ForeignKey(SponsorSection, db_column="section_id", on_delete=models.CASCADE, related_name="sponsors")
    name = models.CharField(max_length=255)
    description = models.TextField(default="", blank=True)
    website = models.TextField(default="", blank=True)
    logo = models.TextField(default="", blank=True)
    is_active = models.IntegerField(default=1)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "sponsors"


class ClubPartner(models.Model):
    id = models.AutoField(primary_key=True)
    club_name = models.CharField(max_length=255)
    university_name = models.CharField(max_length=255)
    representative_name = models.CharField(max_length=255)
    email = models.CharField(max_length=255)
    phone = models.CharField(max_length=64)
    logo = models.TextField(default="", blank=True)
    is_approved = models.IntegerField(default=0)
    created_at = models.CharField(max_length=64, default=now_str)

    class Meta:
        db_table = "club_partners"


class Announcement(models.Model):
    id = models.AutoField(primary_key=True)
    title = models.CharField(max_length=255)
    body = models.TextField()
    priority = models.CharField(max_length=64, default="info")
    is_published = models.IntegerField(default=1)
    created_at = models.CharField(max_length=64, default=now_str)

    class Meta:
        db_table = "announcements"


class ScheduleSlot(models.Model):
    id = models.AutoField(primary_key=True)
    day = models.CharField(max_length=32, default="day_1")
    start_time = models.CharField(max_length=64)
    end_time = models.CharField(max_length=64, default="", blank=True)
    title = models.CharField(max_length=255)
    location = models.CharField(max_length=255)
    contest = models.ForeignKey(Contest, db_column="contest_id", null=True, blank=True, on_delete=models.SET_NULL, related_name="schedule_slots")
    speaker_or_lead = models.CharField(max_length=255, default="", blank=True)
    is_highlight = models.IntegerField(default=0)
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "schedule_slots"


class Antiquity(models.Model):
    id = models.AutoField(primary_key=True)
    title = models.CharField(max_length=255)
    description = models.TextField(default="", blank=True)
    images_json = models.TextField(default="[]")
    sort_order = models.IntegerField(default=0)

    class Meta:
        db_table = "antiquities"


class SiteSetting(models.Model):
    key = models.CharField(max_length=255, primary_key=True)
    value = models.TextField(default="", blank=True)

    class Meta:
        db_table = "site_settings"
