from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import crud
import models
from database import get_db
from dependencies import get_current_user

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"],
)


@router.get("/summary")
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: models.Student = Depends(get_current_user),
):
    resume_count = (
        db.query(models.Resume)
        .filter(models.Resume.student_id == current_user.id)
        .count()
    )
    job_count = (
        db.query(models.Job)
        .filter(models.Job.student_id == current_user.id)
        .count()
    )
    interview_count = (
        db.query(models.Interview)
        .filter(models.Interview.student_id == current_user.id)
        .count()
    )

    latest_resume = crud.get_latest_resume(db, current_user.id)
    resume_score = (
        latest_resume.resume_score
        if latest_resume and latest_resume.resume_score is not None
        else 0
    )

    latest_match = crud.get_latest_job_match(db, current_user.id)

    return {
        "resume_score": resume_score,
        "jobs": job_count,
        "interviews": interview_count,
        "resume_versions": resume_count,
        "latest_match_score": latest_match.match_score if latest_match else None,
    }
