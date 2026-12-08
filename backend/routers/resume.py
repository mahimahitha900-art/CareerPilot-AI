import json
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session

import crud
from ai_service import AIServiceError, analyze_resume
from database import get_db
from dependencies import get_current_user
from utils import extract_text_from_pdf

router = APIRouter(
    prefix="/resume",
    tags=["Resume"],
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
DEFAULT_UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"
UPLOAD_FOLDER = Path(os.getenv("UPLOAD_DIR", str(DEFAULT_UPLOAD_DIR)))
UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)


def _format_resume_payload(resume, student_name: str) -> dict:
    parsed_analysis = crud.safe_parse_stored_json(resume.analysis)
    return {
        "id": resume.id,
        "student": student_name,
        "version": resume.version,
        "filename": resume.filename,
        "resume_score": resume.resume_score,
        "analysis": parsed_analysis,
        "has_analysis": parsed_analysis is not None,
        "is_current": resume.is_current,
        "uploaded_at": resume.uploaded_at.isoformat() if resume.uploaded_at else None,
    }


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a PDF resume, extract its text, and store a new resume version."""
    original_name = Path(file.filename or "resume.pdf").name
    if not original_name.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail="PDF file exceeds the 10 MB size limit.",
        )

    UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
    unique_disk_name = f"{current_user.id}_{uuid.uuid4().hex[:8]}_{original_name}"
    file_path = UPLOAD_FOLDER / unique_disk_name

    with open(file_path, "wb") as buffer:
        buffer.write(content)

    try:
        extracted_text = extract_text_from_pdf(str(file_path))
    except Exception as exc:
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail=f"Failed to read PDF file: {exc}",
        ) from exc

    if not extracted_text or not extracted_text.strip():
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail="Could not extract text from this PDF. Please upload a text-based PDF resume.",
        )

    new_resume = crud.create_resume(
        db=db,
        student_id=current_user.id,
        filename=original_name,
        resume_text=extracted_text,
    )

    return {
        "success": True,
        "message": "Resume uploaded successfully.",
        "data": {
            "id": new_resume.id,
            "student": current_user.name,
            "version": new_resume.version,
            "filename": new_resume.filename,
            "preview": extracted_text[:500],
            "uploaded_at": new_resume.uploaded_at.isoformat() if new_resume.uploaded_at else None,
        },
    }


@router.post("/analyze")
def analyze_uploaded_resume(
    version: int | None = Query(default=None),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Analyze the current (or specified) resume version using Gemini AI."""
    if version is not None:
        target_resume = crud.get_resume_by_version(db, current_user.id, version)
        if target_resume is None:
            raise HTTPException(status_code=404, detail="Resume version not found.")
    else:
        target_resume = crud.get_latest_resume(db, current_user.id)
        if target_resume is None:
            raise HTTPException(status_code=400, detail="No resume uploaded.")

    try:
        analysis = analyze_resume(target_resume.resume_text)
    except AIServiceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    target_resume.analysis = json.dumps(analysis)
    if "resume_score" in analysis:
        target_resume.resume_score = int(analysis["resume_score"])

    db.commit()
    db.refresh(target_resume)

    return {
        "success": True,
        "message": "Resume analyzed successfully.",
        "data": {
            "id": target_resume.id,
            "student": current_user.name,
            "version": target_resume.version,
            "resume_filename": target_resume.filename,
            **analysis,
        },
    }


@router.get("/latest")
def get_latest_resume_details(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the active/latest resume and its saved AI analysis."""
    latest = crud.get_latest_resume(db, current_user.id)
    if latest is None:
        raise HTTPException(status_code=404, detail="No resume uploaded yet.")

    return {
        "success": True,
        "data": _format_resume_payload(latest, current_user.name),
    }


@router.get("/history")
def get_resume_history(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return all uploaded resume versions for the current student."""
    resumes = crud.get_resume_history(db, current_user.id)

    return {
        "success": True,
        "data": [
            {
                "id": resume.id,
                "version": resume.version,
                "filename": resume.filename,
                "resume_score": resume.resume_score,
                "has_analysis": bool(resume.analysis),
                "uploaded_at": resume.uploaded_at.isoformat() if resume.uploaded_at else None,
                "is_current": resume.is_current,
            }
            for resume in resumes
        ],
    }


@router.get("/version/{version}")
def get_resume_version(
    version: int,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch a specific resume version including its saved analysis."""
    resume = crud.get_resume_by_version(db, current_user.id, version)
    if resume is None:
        raise HTTPException(status_code=404, detail="Resume version not found.")

    payload = _format_resume_payload(resume, current_user.name)
    payload["resume_text"] = resume.resume_text
    return {
        "success": True,
        "data": payload,
    }


@router.put("/version/{version}/activate")
def activate_resume(
    version: int,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Set a specific uploaded resume version as the active resume."""
    resume = crud.activate_resume_version(db, current_user.id, version)
    if resume is None:
        raise HTTPException(status_code=404, detail="Resume version not found.")

    return {
        "success": True,
        "message": f"Resume Version {version} is now active.",
        "data": _format_resume_payload(resume, current_user.name),
    }


@router.delete("/version/{version}")
def delete_resume(
    version: int,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a specific resume version."""
    deleted = crud.delete_resume_version(db, current_user.id, version)
    if deleted is None:
        raise HTTPException(status_code=404, detail="Resume version not found.")

    return {
        "success": True,
        "message": f"Resume Version {version} deleted.",
    }
