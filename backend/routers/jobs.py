from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

import crud
import schemas
from ai_service import AIServiceError, match_resume_with_job
from database import get_db
from dependencies import get_current_user

router = APIRouter(
    prefix="/jobs",
    tags=["Jobs"],
)


def _format_match_payload(match, job) -> dict:
    parsed = crud.safe_parse_stored_json(match.result_json) or {}
    return {
        "match_id": match.id,
        "job_id": job.id,
        "resume_id": match.resume_id,
        "job_title": job.job_title,
        "company": job.company,
        "match_score": match.match_score,
        "matching_skills": parsed.get("matching_skills", []),
        "missing_skills": parsed.get("missing_skills", []),
        "recommendations": parsed.get("recommendations", []),
        "created_at": match.created_at.isoformat() if match.created_at else None,
    }


@router.post("/upload")
def upload_job(
    job: schemas.JobCreate,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload and save a target job description."""
    if not job.job_title.strip() or not job.description.strip():
        raise HTTPException(
            status_code=400,
            detail="Job title and description are required.",
        )

    new_job = crud.create_job(
        db=db,
        student_id=current_user.id,
        job_title=job.job_title,
        company=job.company,
        description=job.description,
    )

    return {
        "success": True,
        "message": "Job description uploaded successfully.",
        "data": {
            "job_id": new_job.id,
            "job_title": new_job.job_title,
            "company": new_job.company,
            "description": new_job.description,
            "uploaded_at": new_job.uploaded_at.isoformat() if new_job.uploaded_at else None,
        },
    }


@router.get("/")
def list_jobs(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all saved job descriptions for the logged-in student."""
    jobs = crud.get_jobs(db, current_user.id)
    results = []
    for job in jobs:
        latest_match = crud.get_latest_job_match(db, current_user.id, job_id=job.id)
        results.append({
            "job_id": job.id,
            "job_title": job.job_title,
            "company": job.company,
            "description": job.description,
            "uploaded_at": job.uploaded_at.isoformat() if job.uploaded_at else None,
            "latest_match_score": latest_match.match_score if latest_match else None,
        })

    return {
        "success": True,
        "data": results,
    }


@router.get("/latest")
def get_latest_job(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get the latest job description uploaded by the currently logged-in student."""
    job = crud.get_latest_job(db, current_user.id)
    if job is None:
        raise HTTPException(
            status_code=404,
            detail="No job description uploaded.",
        )

    latest_match = crud.get_latest_job_match(db, current_user.id, job_id=job.id)
    return {
        "success": True,
        "data": {
            "job_id": job.id,
            "job_title": job.job_title,
            "company": job.company,
            "description": job.description,
            "uploaded_at": job.uploaded_at.isoformat() if job.uploaded_at else None,
            "latest_match": _format_match_payload(latest_match, job) if latest_match else None,
        },
    }


@router.get("/match/latest")
def get_latest_saved_match(
    job_id: int | None = Query(default=None),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the latest saved AI match result from the database without calling Gemini."""
    match = crud.get_latest_job_match(db, current_user.id, job_id=job_id)
    if match is None:
        raise HTTPException(
            status_code=404,
            detail="No saved job match analysis found yet.",
        )

    job = crud.get_job(db, current_user.id, match.job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Associated job not found.")

    return {
        "success": True,
        "data": _format_match_payload(match, job),
    }


@router.post("/match")
def match_job(
    job_id: int | None = Query(default=None),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Compare the active resume with the specified (or latest) job description and persist the result."""
    resume = crud.get_latest_resume(db, current_user.id)
    if resume is None:
        raise HTTPException(status_code=400, detail="No resume uploaded.")

    if job_id is not None:
        job = crud.get_job(db, current_user.id, job_id)
        if job is None:
            raise HTTPException(status_code=404, detail="Selected job description not found.")
    else:
        job = crud.get_latest_job(db, current_user.id)
        if job is None:
            raise HTTPException(status_code=400, detail="No job description uploaded.")

    try:
        result = match_resume_with_job(resume.resume_text, job.description)
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    saved_match = crud.save_job_match(
        db=db,
        student_id=current_user.id,
        resume_id=resume.id,
        job_id=job.id,
        match_result=result,
    )

    return {
        "success": True,
        "message": "Resume matched successfully.",
        "data": _format_match_payload(saved_match, job),
    }


@router.delete("/{job_id}")
def delete_job(
    job_id: int,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a saved job description and its associated matches/interviews."""
    deleted = crud.delete_job(db, current_user.id, job_id)
    if deleted is None:
        raise HTTPException(status_code=404, detail="Job description not found.")

    return {
        "success": True,
        "message": "Job description deleted.",
    }
