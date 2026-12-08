import json
import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel

from schemas import (
    InterviewQuestionsResult,
    JobMatchResult,
    ResumeAnalysisResult,
)

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env", override=False)

AI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
MAX_INPUT_CHARS = 25000


class AIServiceError(Exception):
    """Raised when the Gemini AI provider fails or is misconfigured."""


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise AIServiceError(
            "GEMINI_API_KEY is not configured. Please add it to backend/.env or your environment variables."
        )
    return genai.Client(api_key=api_key)


def _truncate_text(value: str, limit: int = MAX_INPUT_CHARS) -> str:
    text = (value or "").strip()
    if len(text) <= limit:
        return text
    return text[:limit] + "\n...[truncated]"


def parse_json_response(text: str) -> dict:
    """Strip optional markdown fences and parse a JSON object from model text."""
    cleaned = (text or "").strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    cleaned = cleaned.strip()

    start_idx = cleaned.find("{")
    end_idx = cleaned.rfind("}")
    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        cleaned = cleaned[start_idx : end_idx + 1]

    return json.loads(cleaned)


def _generate_structured_json(prompt: str, schema_model: type[BaseModel]) -> dict:
    """Invoke Gemini 3.8 Flash via the Interactions API with a strict JSON schema."""
    client = _get_client()
    try:
        interaction = client.interactions.create(
            model=AI_MODEL,
            input=prompt,
            store=False,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": schema_model.model_json_schema(),
            },
        )
        raw_text = interaction.output_text or ""
    except Exception as exc:
        raise AIServiceError(f"Gemini AI request failed: {exc}") from exc

    if not raw_text.strip():
        raise AIServiceError("Gemini AI returned an empty response.")

    try:
        parsed = schema_model.model_validate_json(raw_text)
        return parsed.model_dump()
    except Exception:
        try:
            fallback_dict = parse_json_response(raw_text)
            parsed = schema_model.model_validate(fallback_dict)
            return parsed.model_dump()
        except Exception as exc:
            raise AIServiceError(f"Failed to parse structured AI response: {exc}") from exc


def analyze_resume(resume_text: str) -> dict:
    """Analyze a resume and return ATS score, skills, gaps, and improvements."""
    safe_resume = _truncate_text(resume_text)
    prompt = f"""
You are an expert ATS Resume Reviewer and Technical Career Coach.

Analyze the following student resume carefully.
Provide:
- resume_score: integer 0-100 reflecting ATS clarity, measurable impact, skills, and formatting quality.
- technical_skills: list of concrete technical skills, languages, frameworks, and tools found in the resume.
- missing_skills: list of important modern skills or keywords missing for strong software/tech placements.
- career_recommendations: 3 to 5 specific target roles or career action steps tailored to this profile.
- resume_improvements: 3 to 6 concrete, actionable edits (e.g., adding metrics, action verbs, project structure).

Resume:
{safe_resume}
"""
    return _generate_structured_json(prompt, ResumeAnalysisResult)


def match_resume_with_job(resume_text: str, job_description: str) -> dict:
    """Compare a resume against a job description and return alignment insights."""
    safe_resume = _truncate_text(resume_text)
    safe_jd = _truncate_text(job_description)
    prompt = f"""
You are an expert AI Career Advisor and Technical Recruiter.

Compare the resume below against the target job description.
Provide:
- match_score: integer 0-100 reflecting how well the candidate matches the role requirements.
- matching_skills: list of overlapping skills, tools, and qualifications present in both.
- missing_skills: list of required or preferred skills from the job description not clearly shown in the resume.
- recommendations: 3 to 5 specific actions to tailor the resume and close gaps for this exact role.

Resume:
{safe_resume}

Job Description:
{safe_jd}
"""
    return _generate_structured_json(prompt, JobMatchResult)


def generate_interview_questions(resume_text: str, job_description: str) -> dict:
    """Generate tailored technical, behavioral, HR, and coding interview questions."""
    safe_resume = _truncate_text(resume_text)
    safe_jd = _truncate_text(job_description)
    prompt = f"""
You are an experienced Technical Interviewer.

Based on the candidate resume and job description below, generate a realistic, tailored interview preparation set:
- technical: exactly 5 technical questions tailored to the candidate's stack and the job requirements.
- behavioral: exactly 3 behavioral questions suited for STAR-method answers.
- hr: exactly 3 HR / cultural / situational questions.
- coding: exactly 2 algorithmic / practical coding questions relevant to the role.

For every question, set difficulty strictly to "Easy", "Medium", or "Hard", and provide a concise, high-signal model answer.

Resume:
{safe_resume}

Job Description:
{safe_jd}
"""
    return _generate_structured_json(prompt, InterviewQuestionsResult)
