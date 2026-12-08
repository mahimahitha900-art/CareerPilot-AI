import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import fitz
from fastapi.testclient import TestClient

# Configure isolated test environment BEFORE importing backend.main
TEST_DIR = tempfile.TemporaryDirectory()
TEST_DB_PATH = Path(TEST_DIR.name) / "test_careerpilot.db"
TEST_UPLOAD_DIR = Path(TEST_DIR.name) / "uploads"
TEST_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"
os.environ["JWT_SECRET_KEY"] = "test_secret_key_for_ci_only_32_chars"
os.environ["GEMINI_API_KEY"] = "test_api_key"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOAD_DIR)

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import main  # noqa: E402


def _make_sample_pdf_bytes(text: str = "Python FastAPI PostgreSQL React Docker") -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


class CareerPilotApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(main.app)

    @classmethod
    def tearDownClass(cls):
        cls.client.close()
        main.engine.dispose()
        try:
            TEST_DIR.cleanup()
        except OSError:
            pass

    def _register_and_login(self, name: str, email: str, password: str = "secret123"):
        reg = self.client.post(
            "/students/",
            json={"name": name, "email": email, "password": password},
        )
        self.assertEqual(reg.status_code, 201, reg.text)
        login = self.client.post(
            "/auth/login",
            json={"email": email, "password": password},
        )
        self.assertEqual(login.status_code, 200, login.text)
        data = login.json()
        return data["user"], {"Authorization": f"Bearer {data['access_token']}"}

    def test_health_and_root(self):
        root_res = self.client.get("/")
        self.assertEqual(root_res.status_code, 200)
        health_res = self.client.get("/health")
        self.assertEqual(health_res.status_code, 200)
        self.assertEqual(health_res.json()["database"], "connected")

    def test_auth_duplicate_email_and_idor_protection(self):
        user1, headers1 = self._register_and_login("Alice", "Alice@Example.com")
        user2, headers2 = self._register_and_login("Bob", "bob@example.com")

        # Duplicate email rejected cleanly (case-insensitive)
        dup = self.client.post(
            "/students/",
            json={"name": "Alice2", "email": "alice@example.com", "password": "secret123"},
        )
        self.assertEqual(dup.status_code, 400)

        # Cross-student access blocked
        self.assertEqual(
            self.client.get(f"/students/{user1['id']}", headers=headers2).status_code,
            403,
        )
        self.assertEqual(
            self.client.delete(f"/students/{user1['id']}", headers=headers2).status_code,
            403,
        )

        # Self profile update works
        upd = self.client.put(
            "/students/me",
            headers=headers1,
            json={"name": "Alice Updated"},
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.json()["name"], "Alice Updated")

        # Own profile listing only returns own record
        list_res = self.client.get("/students/", headers=headers2)
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.json()), 1)
        self.assertEqual(list_res.json()[0]["id"], user2["id"])

    def test_end_to_end_resume_jobs_interview_dashboard(self):
        _, headers = self._register_and_login("Charlie", "charlie@example.com")

        # Reject non-PDF
        bad_upload = self.client.post(
            "/resume/upload",
            headers=headers,
            files={"file": ("notes.txt", b"hello", "text/plain")},
        )
        self.assertEqual(bad_upload.status_code, 400)

        # Upload PDF resume
        pdf_bytes = _make_sample_pdf_bytes()
        up_res = self.client.post(
            "/resume/upload",
            headers=headers,
            files={"file": ("charlie_resume.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(up_res.status_code, 200, up_res.text)
        self.assertEqual(up_res.json()["data"]["version"], 1)

        # Mock Gemini resume analysis
        fake_analysis = {
            "resume_score": 88,
            "technical_skills": ["Python", "FastAPI", "PostgreSQL"],
            "missing_skills": ["Kubernetes"],
            "career_recommendations": ["Backend Engineer"],
            "resume_improvements": ["Add throughput metrics"],
        }
        with patch("routers.resume.analyze_resume", return_value=fake_analysis):
            an_res = self.client.post("/resume/analyze", headers=headers)
        self.assertEqual(an_res.status_code, 200, an_res.text)
        self.assertEqual(an_res.json()["data"]["resume_score"], 88)

        # Verify persisted JSON analysis returned by /resume/latest
        latest_res = self.client.get("/resume/latest", headers=headers)
        self.assertEqual(latest_res.status_code, 200)
        self.assertEqual(latest_res.json()["data"]["analysis"]["resume_score"], 88)

        # Upload job (company optional)
        job_res = self.client.post(
            "/jobs/upload",
            headers=headers,
            json={
                "job_title": "Backend Developer",
                "company": "",
                "description": "Build FastAPI and PostgreSQL APIs.",
            },
        )
        self.assertEqual(job_res.status_code, 200, job_res.text)
        job_id = job_res.json()["data"]["job_id"]

        # Mock Gemini job match & verify persistence
        fake_match = {
            "match_score": 91,
            "matching_skills": ["Python", "FastAPI", "PostgreSQL"],
            "missing_skills": ["Redis"],
            "recommendations": ["Mention caching experience"],
        }
        with patch("routers.jobs.match_resume_with_job", return_value=fake_match):
            match_res = self.client.post(f"/jobs/match?job_id={job_id}", headers=headers)
        self.assertEqual(match_res.status_code, 200, match_res.text)
        self.assertEqual(match_res.json()["data"]["match_score"], 91)

        saved_match = self.client.get(f"/jobs/match/latest?job_id={job_id}", headers=headers)
        self.assertEqual(saved_match.status_code, 200)
        self.assertEqual(saved_match.json()["data"]["match_score"], 91)

        # Mock Gemini interview generation
        fake_interview = {
            "technical": [{"question": "Explain FastAPI Depends", "answer": "DI", "difficulty": "Medium"}],
            "behavioral": [{"question": "Tell me about a challenge", "answer": "STAR", "difficulty": "Easy"}],
            "hr": [{"question": "Why this role?", "answer": "Growth", "difficulty": "Easy"}],
            "coding": [{"question": "Two Sum", "answer": "Hash map O(n)", "difficulty": "Easy"}],
        }
        with patch("routers.interview.generate_interview_questions", return_value=fake_interview):
            iv_res = self.client.post(f"/interview/generate?job_id={job_id}", headers=headers)
        self.assertEqual(iv_res.status_code, 200, iv_res.text)

        iv_hist = self.client.get("/interview/history", headers=headers)
        self.assertEqual(iv_hist.status_code, 200)
        self.assertEqual(iv_hist.json()["data"][0]["job_title"], "Backend Developer")

        # Dashboard summary
        dash_res = self.client.get("/dashboard/summary", headers=headers)
        self.assertEqual(dash_res.status_code, 200)
        dash_data = dash_res.json()
        self.assertEqual(dash_data["resume_score"], 88)
        self.assertEqual(dash_data["jobs"], 1)
        self.assertEqual(dash_data["interviews"], 1)
        self.assertEqual(dash_data["resume_versions"], 1)
        self.assertEqual(dash_data["latest_match_score"], 91)


if __name__ == "__main__":
    unittest.main()
