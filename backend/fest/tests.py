import json
from pathlib import Path

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase

from fest.models import (
    Announcement,
    ClubPartner,
    ExamAttempt,
    ExamConfig,
    ExamQuestion,
    Registration,
)
from fest.seed import seed_database


class FestApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        seed_database()

    def setUp(self):
        self.client = Client()

    def test_public_endpoints_return_seeded_data(self):
        res_boot = self.client.get("/api/bootstrap/")
        self.assertEqual(res_boot.status_code, 200)
        boot = res_boot.json()
        self.assertIsNone(boot["user"])
        total_segments = sum(len(col) for col in boot["footer_segments"])
        self.assertGreaterEqual(total_segments, 8)

        res_home = self.client.get("/api/home/")
        self.assertEqual(res_home.status_code, 200)
        home = res_home.json()
        self.assertGreater(home["total_prize"], 0)
        self.assertGreaterEqual(home["track_count"], 1)
        self.assertGreater(len(home["contests"]), 0)

        res_contests = self.client.get("/api/contests/")
        self.assertEqual(res_contests.status_code, 200)
        contests = res_contests.json()["contests"]
        first_slug = contests[0]["slug"]

        res_detail = self.client.get(f"/api/contests/{first_slug}/")
        self.assertEqual(res_detail.status_code, 200)
        self.assertEqual(res_detail.json()["contest"]["slug"], first_slug)

        self.assertEqual(self.client.get("/api/schedule/").status_code, 200)
        self.assertEqual(self.client.get("/api/antiquity/").status_code, 200)
        self.assertEqual(self.client.get("/api/support/").status_code, 200)

    def test_register_and_track_flow(self):
        res_cfg = self.client.get("/api/register/config/")
        self.assertEqual(res_cfg.status_code, 200)
        contests = res_cfg.json()["contests"]
        contest = next((c for c in contests if c["is_registration_open"] and not c["is_hackathon"]), contests[0])

        payload = {
            "contest": contest["id"],
            "team_name": "Django React Titans",
            "institution": "Dhaka International University",
            "department": "CSE",
            "leader_name": "Rakib Hasan",
            "leader_email": "rakib@example.com",
            "leader_phone": "01700001111",
            "leader_student_id": "CSE-70-901",
            "leader_tshirt_size": "L",
            "idea": "Smart campus platform",
            "payment_method": "bkash",
            "transaction_id": "TRX998877",
            "members": [
                {
                    "name": "Nadia Islam",
                    "email": "nadia@example.com",
                    "phone": "01700002222",
                    "student_id": "CSE-70-902",
                    "institution": "Dhaka International University",
                    "department": "CSE",
                    "tshirt_size": "M",
                }
            ]
            if contest["team_size_max"] > 1
            else [],
        }
        res_reg = self.client.post("/api/register/", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(res_reg.status_code, 201, res_reg.content.decode("utf-8"))
        data = res_reg.json()
        self.assertTrue(data["ok"])
        code = data["tracking_code"]

        res_track = self.client.get(f"/api/track/?code={code}")
        self.assertEqual(res_track.status_code, 200)
        track = res_track.json()
        self.assertFalse(track["not_found"])
        self.assertEqual(track["reg"]["team_name"], "Django React Titans")

    def test_participant_login_portal_and_exam_lock(self):
        res_cfg = self.client.get("/api/register/config/")
        contest = next((c for c in res_cfg.json()["contests"] if c["is_registration_open"] and not c["is_hackathon"]), res_cfg.json()["contests"][0])
        res_reg = self.client.post(
            "/api/register/",
            data=json.dumps(
                {
                    "contest": contest["id"],
                    "team_name": "Exam Test Team",
                    "institution": "Dhaka International University",
                    "department": "CSE",
                    "leader_name": "Exam Tester",
                    "leader_email": "exam@example.com",
                    "leader_phone": "01711112222",
                    "leader_student_id": "CSE-99-001",
                    "leader_tshirt_size": "L",
                    "payment_method": "bkash",
                    "transaction_id": "TRXEXAM1",
                    "members": [
                        {
                            "name": "Member Two",
                            "email": "m2@example.com",
                            "phone": "01711113333",
                            "student_id": "CSE-99-002",
                            "institution": "Dhaka International University",
                            "department": "CSE",
                            "tshirt_size": "M",
                        }
                    ]
                    if contest["team_size_max"] > 1
                    else [],
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(res_reg.status_code, 201)
        code = res_reg.json()["tracking_code"]
        reg = Registration.objects.filter(tracking_code=code).first()
        self.assertIsNotNone(reg)

        res_login = self.client.post(
            "/api/auth/login/",
            data=json.dumps(
                {
                    "tracking_code": reg.tracking_code,
                    "role": "participant",
                    "password": reg.tracking_code,
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(res_login.status_code, 200)
        self.assertEqual(res_login.json()["redirect_to"], "/portal/")

        res_portal = self.client.get("/api/portal/")
        self.assertEqual(res_portal.status_code, 200)
        self.assertEqual(res_portal.json()["reg"]["tracking_code"], reg.tracking_code)

        ExamConfig.objects.update_or_create(
            contest_id=reg.contest_id,
            defaults={
                "is_published": 1,
                "answers_published": 0,
                "start_time": "2026-01-01T00:00",
                "end_time": "2028-12-31T23:59",
                "tab_switch_warning": "No tab switch",
                "exam_rules_json": json.dumps(["Rule 1"]),
            },
        )
        ExamQuestion.objects.create(
            contest_id=reg.contest_id,
            question_text="2 + 2 = ?",
            option_a="3",
            option_b="4",
            option_c="5",
            option_d="6",
            correct_option="B",
            marks=10,
        )

        res_exam = self.client.get(f"/api/portal/exam/{reg.contest_id}/?start=1")
        self.assertEqual(res_exam.status_code, 200)
        self.assertGreaterEqual(len(res_exam.json()["questions"]), 1)

        res_lock = self.client.post(f"/api/portal/exam/{reg.contest_id}/lock/")
        self.assertEqual(res_lock.status_code, 200)
        self.assertTrue(res_lock.json()["ok"])
        attempt = ExamAttempt.objects.filter(registration_id=reg.id, contest_id=reg.contest_id).first()
        self.assertIsNotNone(attempt)
        self.assertEqual(attempt.is_locked, 1)

    def test_manager_auth_and_crud(self):
        self.assertEqual(self.client.get("/api/manage/dashboard/").status_code, 401)

        res_login = self.client.post(
            "/api/auth/login/",
            data=json.dumps(
                {
                    "tracking_code": "Mushfiq",
                    "role": "manager",
                    "password": "admin123",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(res_login.status_code, 200)
        self.assertEqual(res_login.json()["redirect_to"], "/fest-manage/")

        res_dash = self.client.get("/api/manage/dashboard/")
        self.assertEqual(res_dash.status_code, 200)
        self.assertIn("contests", res_dash.json())

        res_csv = self.client.get("/api/manage/registrations/?export=csv")
        self.assertEqual(res_csv.status_code, 200)
        self.assertIn("text/csv", res_csv["Content-Type"])

        res_ann = self.client.post(
            "/api/manage/updates/",
            data=json.dumps({"form_type": "announcement", "title": "Test Notice", "body": "Body", "priority": "urgent"}),
            content_type="application/json",
        )
        self.assertEqual(res_ann.status_code, 200)
        self.assertTrue(Announcement.objects.filter(title="Test Notice").exists())

        logo_upload = SimpleUploadedFile("test_club.png", b"\x89PNG\r\n\x1a\n", content_type="image/png")
        res_cp = self.client.post(
            "/api/club-partner/",
            data={
                "club_name": "Test Robotics Club",
                "university_name": "DIU",
                "representative_name": "Arif Hasan",
                "email": "club@diu.edu.bd",
                "phone": "01711223344",
                "logo": logo_upload,
            },
        )
        self.assertEqual(res_cp.status_code, 201)
        cp = ClubPartner.objects.filter(club_name="Test Robotics Club").first()
        self.assertIsNotNone(cp)
        uploaded_name = Path(cp.logo).name
        res_cp_del = self.client.post(f"/api/manage/club-partners/{cp.id}/delete/")
        self.assertEqual(res_cp_del.status_code, 200)
        self.assertFalse(ClubPartner.objects.filter(id=cp.id).exists())
        uploaded_path = Path(settings.UPLOAD_DIR) / uploaded_name
        if uploaded_path.exists():
            uploaded_path.unlink()

    def test_full_dynamic_admin_controls(self):
        res_login = self.client.post(
            "/api/auth/login/",
            data=json.dumps({"tracking_code": "Mushfiq", "role": "manager", "password": "admin123"}),
            content_type="application/json",
        )
        self.assertEqual(res_login.status_code, 200)

        # Site Settings read/save -> bootstrap reflects updates
        res_get = self.client.get("/api/manage/site-settings/")
        self.assertEqual(res_get.status_code, 200)
        self.assertIn("site_config", res_get.json())

        res_save = self.client.post(
            "/api/manage/site-settings/",
            data=json.dumps({"site_title": "Custom Dynamic Fest 2027", "venue_name": "DIU Main Auditorium"}),
            content_type="application/json",
        )
        self.assertEqual(res_save.status_code, 200)
        boot = self.client.get("/api/bootstrap/").json()
        self.assertEqual(boot["site_config"]["site_title"], "Custom Dynamic Fest 2027")
        self.assertEqual(boot["site_config"]["venue_name"], "DIU Main Auditorium")

        # Antiquity Archive CRUD
        res_ant = self.client.post(
            "/api/manage/antiquities/",
            data=json.dumps({"title": "Winter Archive 2025", "description": "Gallery", "images": ["/static/images/fest-logo-2027.png"], "sort_order": 9}),
            content_type="application/json",
        )
        self.assertEqual(res_ant.status_code, 201)
        ant_id = res_ant.json()["id"]

        res_ant_edit = self.client.post(
            f"/api/manage/antiquities/{ant_id}/",
            data=json.dumps({"title": "Winter Archive Edited", "description": "Updated", "images": ["/static/images/fest-logo-2027.png"], "sort_order": 1}),
            content_type="application/json",
        )
        self.assertEqual(res_ant_edit.status_code, 200)
        self.assertEqual(res_ant_edit.json()["antiquity"]["title"], "Winter Archive Edited")

        res_ant_del = self.client.delete(f"/api/manage/antiquities/{ant_id}/")
        self.assertEqual(res_ant_del.status_code, 200)

        # Notice & Schedule Edit + Toggle
        self.client.post(
            "/api/manage/updates/",
            data=json.dumps({"form_type": "announcement", "title": "Draft Notice", "body": "Initial"}),
            content_type="application/json",
        )
        ann = Announcement.objects.filter(title="Draft Notice").first()
        self.assertIsNotNone(ann)
        res_edit_ann = self.client.post(
            f"/api/manage/updates/announcements/{ann.id}/",
            data=json.dumps({"title": "Edited Notice", "body": "Updated body", "priority": "important", "is_published": 1}),
            content_type="application/json",
        )
        self.assertEqual(res_edit_ann.status_code, 200)
        ann.refresh_from_db()
        self.assertEqual(ann.title, "Edited Notice")

        res_toggle_ann = self.client.post(
            f"/api/manage/updates/announcements/{ann.id}/",
            data=json.dumps({"action": "toggle"}),
            content_type="application/json",
        )
        self.assertEqual(res_toggle_ann.status_code, 200)
        self.assertEqual(res_toggle_ann.json()["is_published"], 0)
