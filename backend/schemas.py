from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# ==========================================
# Student Schemas
# ==========================================

class StudentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class StudentResponse(BaseModel):
    id: int
    name: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class StudentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    email: str | None = Field(default=None, min_length=3, max_length=255)
    password: str | None = Field(default=None, min_length=6, max_length=128)


# ==========================================
# Authentication Schemas
# ==========================================

class LoginRequest(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user: StudentResponse | None = None


# ==========================================
# Job Schemas
# ==========================================

class JobCreate(BaseModel):
    job_title: str = Field(..., min_length=1, max_length=200)
    company: str | None = Field(default="", max_length=200)
    description: str = Field(..., min_length=1)


# ==========================================
# Resume Response Schema
# ==========================================

class ResumeResponse(BaseModel):
    version: int
    filename: str
    resume_score: int | None = None
    uploaded_at: str | None = None


# ==========================================
# AI Structured Output Schemas
# ==========================================

class ResumeAnalysisResult(BaseModel):
    resume_score: int = Field(ge=0, le=100)
    technical_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    career_recommendations: list[str] = Field(default_factory=list)
    resume_improvements: list[str] = Field(default_factory=list)


class JobMatchResult(BaseModel):
    match_score: int = Field(ge=0, le=100)
    matching_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)


class InterviewQuestionItem(BaseModel):
    question: str
    answer: str
    difficulty: Literal["Easy", "Medium", "Hard"] | str = "Medium"


class InterviewQuestionsResult(BaseModel):
    technical: list[InterviewQuestionItem] = Field(default_factory=list)
    behavioral: list[InterviewQuestionItem] = Field(default_factory=list)
    hr: list[InterviewQuestionItem] = Field(default_factory=list)
    coding: list[InterviewQuestionItem] = Field(default_factory=list)


# ==========================================
# Job Match Response
# ==========================================

class JobMatchResponse(BaseModel):
    job_title: str
    company: str | None = None
    match_score: int
    matching_skills: list[str]
    missing_skills: list[str]
    recommendations: list[str]


# =====================================================
# Interview Schemas
# =====================================================

class InterviewResponse(BaseModel):
    id: int
    student_id: int
    resume_id: int
    job_id: int
    questions: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
