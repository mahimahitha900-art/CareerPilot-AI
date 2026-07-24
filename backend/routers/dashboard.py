# ======================================================
# dashboard.py
# Dashboard API
#
# Purpose:
# Returns dashboard summary for the logged-in student.
# ======================================================

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from dependencies import get_current_user
import models

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: models.Student = Depends(get_current_user),
):

    resume_count = db.query(models.Resume).filter(
        models.Resume.student_id == current_user.id
    ).count()

    job_count = db.query(models.Job).filter(
        models.Job.student_id == current_user.id
    ).count()

    interview_count = db.query(models.Interview).filter(
        models.Interview.student_id == current_user.id
    ).count()

    latest_resume = (
        db.query(models.Resume)
        .filter(models.Resume.student_id == current_user.id)
        .order_by(models.Resume.uploaded_at.desc())
        .first()
    )

    resume_score = (
        latest_resume.resume_score
        if latest_resume
        else 0
    )

    return {
        "resume_score": resume_score,
        "jobs": job_count,
        "interviews": interview_count,
        "resume_versions": resume_count,
    }