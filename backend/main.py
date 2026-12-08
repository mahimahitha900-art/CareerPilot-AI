import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import engine, get_db
from models import Base
from routers import auth, dashboard, interview, jobs, resume, students

# Create all database tables if they don't already exist.
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CareerPilot AI",
    description="AI-powered Career Guidance Platform using FastAPI, PostgreSQL and Gemini AI",
    version="2.0.0",
)

# =====================================================
# CORS Configuration
# =====================================================
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
frontend_env = os.getenv("FRONTEND_URL", "")
if frontend_env:
    for url in frontend_env.split(","):
        clean_url = url.strip().rstrip("/")
        if clean_url and clean_url not in allowed_origins:
            allowed_origins.append(clean_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?|https://.*\.vercel\.app|https://.*\.onrender\.com|https://.*\.netlify\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =====================================================
# Register API Routers
# =====================================================
app.include_router(students.router)
app.include_router(auth.router)
app.include_router(resume.router)
app.include_router(jobs.router)
app.include_router(interview.router)
app.include_router(dashboard.router)


@app.get("/")
def home():
    """Root endpoint of the application."""
    return {
        "message": "Welcome to CareerPilot AI",
        "version": "2.0.0",
    }


@app.get("/about")
def about():
    """Returns project information."""
    return {
        "project": "CareerPilot AI",
        "developer": "Mahitha",
        "framework": "FastAPI",
        "database": "PostgreSQL",
        "ai_model": "Google Gemini (gemini-3.8-flash)",
    }


@app.get("/health")
def health(db: Session = Depends(get_db)):
    """Verify API and database connectivity."""
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "Healthy",
            "database": "connected",
            "message": "CareerPilot AI Backend is running successfully.",
        }
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {exc}",
        ) from exc
