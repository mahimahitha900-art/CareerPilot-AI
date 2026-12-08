import json

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

import crud
from ai_service import AIServiceError, generate_interview_questions
from database import get_db
from dependencies import get_current_user

router = APIRouter(
    prefix="/interview",
    tags=["Interview"],
)


@router.post("/generate")
def generate_interview(
    job_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_student=Depends(get_current_user),
):
    """Generate interview questions from the active resume and selected (or latest) job."""
    latest_resume = crud.get_latest_resume(db, current_student.id)
    if not latest_resume:
        raise HTTPException(status_code=404, detail="Resume not found.")

    if job_id is not None:
        target_job = crud.get_job(db, current_student.id, job_id)
        if not target_job:
            raise HTTPException(status_code=404, detail="Selected job description not found.")
    else:
        target_job = crud.get_latest_job(db, current_student.id)
        if not target_job:
            raise HTTPException(status_code=404, detail="Job description not found.")

    try:
        interview = generate_interview_questions(
            latest_resume.resume_text,
            target_job.description,
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    saved = crud.save_interview(
        db=db,
        student_id=current_student.id,
        resume_id=latest_resume.id,
        job_id=target_job.id,
        questions=json.dumps(interview),
    )

    return {
        "success": True,
        "message": "Interview questions generated successfully.",
        "interview_id": saved.id,
        "job_title": target_job.job_title,
        "company": target_job.company,
        "resume_version": latest_resume.version,
        "data": interview,
    }


@router.get("/history")
def interview_history(
    db: Session = Depends(get_db),
    current_student=Depends(get_current_user),
):
    """Return all previous interview sessions enriched with job and resume metadata."""
    interviews = crud.get_interviews(db, current_student.id)

    result = []
    for item in interviews:
        try:
            parsed_q = json.loads(item.questions)
        except Exception:
            parsed_q = item.questions

        result.append({
            "id": item.id,
            "student_id": item.student_id,
            "resume_id": item.resume_id,
            "job_id": item.job_id,
            "job_title": item.job.job_title if item.job else None,
            "company": item.job.company if item.job else None,
            "resume_version": item.resume.version if item.resume else None,
            "resume_filename": item.resume.filename if item.resume else None,
            "questions": parsed_q,
            "created_at": item.created_at.isoformat() if item.created_at else None,
        })

    return {
        "success": True,
        "data": result,
    }
