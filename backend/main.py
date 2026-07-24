from fastapi import FastAPI

# Middleware used to allow the React frontend
# to communicate with the FastAPI backend.
from fastapi.middleware.cors import CORSMiddleware

from database import engine
from models import Base

# Import all API routers
from routers import students
from routers import auth
from routers import resume
from routers import jobs
from routers import interview
from routers import dashboard

# =====================================================
# Create Database Tables
# =====================================================
# This creates all tables defined in models.py
# if they don't already exist.
Base.metadata.create_all(bind=engine)

# =====================================================
# Create FastAPI Application
# =====================================================
app = FastAPI(
    title="CareerPilot AI",
    description="AI-powered Career Guidance Platform using FastAPI, PostgreSQL and Gemini AI",
    version="2.0.0"
)

# =====================================================
# CORS Configuration
# =====================================================
# CORS (Cross-Origin Resource Sharing) allows the React
# frontend running on a different port to access this
# FastAPI backend.

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================================================
# Register API Routers
# =====================================================

# Student Management APIs
app.include_router(students.router)

# Authentication APIs
app.include_router(auth.router)

# Resume APIs
app.include_router(resume.router)

# Job Description APIs
app.include_router(jobs.router)

# Interview Schema APIs
app.include_router(interview.router)

# Dasboard
app.include_router(dashboard.router)


# =====================================================
# Home Endpoint
# =====================================================
@app.get("/")
def home():
    """
    Root endpoint of the application.
    """

    return {
        "message": "Welcome to CareerPilot AI 🚀",
        "version": "2.0.0"
    }


# =====================================================
# About Endpoint
# =====================================================
@app.get("/about")
def about():
    """
    Returns project information.
    """

    return {
        "project": "CareerPilot AI",
        "developer": "Mahitha",
        "framework": "FastAPI",
        "database": "PostgreSQL",
        "ai_model": "Google Gemini"
    }


# =====================================================
# Health Check Endpoint
# =====================================================
@app.get("/health")
def health():
    """
    Used to verify whether the backend is running.
    """

    return {
        "status": "Healthy",
        "message": "CareerPilot AI Backend is running successfully."
    }