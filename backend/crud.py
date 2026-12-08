import ast
import json
from sqlalchemy import func
from sqlalchemy.orm import Session

import models
import schemas
from security import hash_password


def safe_parse_stored_json(raw_value: str | None) -> dict | None:
    """Parse JSON (or legacy Python dict repr strings) stored in text columns."""
    if not raw_value:
        return None
    if isinstance(raw_value, dict):
        return raw_value
    try:
        parsed = json.loads(raw_value)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass
    try:
        parsed = ast.literal_eval(raw_value)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass
    return None


# ==========================================
# STUDENT CRUD
# ==========================================

def create_student(db: Session, student: schemas.StudentCreate):
    hashed_password = hash_password(student.password)
    normalized_email = student.email.strip().lower()

    db_student = models.Student(
        name=student.name.strip(),
        email=normalized_email,
        password=hashed_password,
    )

    db.add(db_student)
    db.commit()
    db.refresh(db_student)
    return db_student


def get_student_by_email(db: Session, email: str):
    normalized = (email or "").strip().lower()
    if not normalized:
        return None
    return (
        db.query(models.Student)
        .filter(func.lower(models.Student.email) == normalized)
        .first()
    )


def get_students(db: Session):
    return db.query(models.Student).all()


def get_student(db: Session, student_id: int):
    return (
        db.query(models.Student)
        .filter(models.Student.id == student_id)
        .first()
    )


def update_student(db: Session, student_id: int, name: str, email: str):
    student = get_student(db, student_id)
    if student:
        student.name = name.strip()
        student.email = email.strip().lower()
        db.commit()
        db.refresh(student)
    return student


def delete_student(db: Session, student_id: int):
    student = get_student(db, student_id)
    if student:
        db.delete(student)
        db.commit()
    return student


# ==========================================
# RESUME CRUD
# ==========================================

def get_latest_resume(db: Session, student_id: int):
    current = (
        db.query(models.Resume)
        .filter(
            models.Resume.student_id == student_id,
            models.Resume.is_current == 1,
        )
        .order_by(models.Resume.version.desc())
        .first()
    )
    if current:
        return current
    return (
        db.query(models.Resume)
        .filter(models.Resume.student_id == student_id)
        .order_by(models.Resume.version.desc())
        .first()
    )


def get_next_resume_version(db: Session, student_id: int) -> int:
    latest = (
        db.query(models.Resume)
        .filter(models.Resume.student_id == student_id)
        .order_by(models.Resume.version.desc())
        .first()
    )
    return latest.version + 1 if latest else 1


def deactivate_current_resume(db: Session, student_id: int):
    (
        db.query(models.Resume)
        .filter(
            models.Resume.student_id == student_id,
            models.Resume.is_current == 1,
        )
        .update({"is_current": 0})
    )
    db.commit()


def create_resume(
    db: Session,
    student_id: int,
    filename: str,
    resume_text: str,
):
    version = get_next_resume_version(db, student_id)
    deactivate_current_resume(db, student_id)

    resume = models.Resume(
        student_id=student_id,
        version=version,
        filename=filename,
        resume_text=resume_text,
        is_current=1,
    )

    db.add(resume)
    db.commit()
    db.refresh(resume)
    return resume


def get_resume_history(db: Session, student_id: int):
    return (
        db.query(models.Resume)
        .filter(models.Resume.student_id == student_id)
        .order_by(models.Resume.version.desc())
        .all()
    )


def get_resume_by_version(db: Session, student_id: int, version: int):
    return (
        db.query(models.Resume)
        .filter(
            models.Resume.student_id == student_id,
            models.Resume.version == version,
        )
        .first()
    )


def activate_resume_version(db: Session, student_id: int, version: int):
    resume = get_resume_by_version(db, student_id, version)
    if not resume:
        return None
    deactivate_current_resume(db, student_id)
    resume.is_current = 1
    db.commit()
    db.refresh(resume)
    return resume


def delete_resume_version(db: Session, student_id: int, version: int):
    resume = get_resume_by_version(db, student_id, version)
    if not resume:
        return None
    was_current = resume.is_current == 1
    db.delete(resume)
    db.commit()

    if was_current:
        fallback = (
            db.query(models.Resume)
            .filter(models.Resume.student_id == student_id)
            .order_by(models.Resume.version.desc())
            .first()
        )
        if fallback:
            fallback.is_current = 1
            db.commit()
    return resume


# ==========================================
# JOB CRUD
# ==========================================

def create_job(
    db: Session,
    student_id: int,
    job_title: str,
    company: str | None,
    description: str,
):
    job = models.Job(
        student_id=student_id,
        job_title=job_title.strip(),
        company=(company or "").strip() or None,
        description=description.strip(),
    )

    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def get_jobs(db: Session, student_id: int):
    return (
        db.query(models.Job)
        .filter(models.Job.student_id == student_id)
        .order_by(models.Job.uploaded_at.desc(), models.Job.id.desc())
        .all()
    )


def get_job(db: Session, student_id: int, job_id: int):
    return (
        db.query(models.Job)
        .filter(
            models.Job.student_id == student_id,
            models.Job.id == job_id,
        )
        .first()
    )


def get_latest_job(db: Session, student_id: int):
    return (
        db.query(models.Job)
        .filter(models.Job.student_id == student_id)
        .order_by(models.Job.uploaded_at.desc(), models.Job.id.desc())
        .first()
    )


def delete_job(db: Session, student_id: int, job_id: int):
    job = get_job(db, student_id, job_id)
    if not job:
        return None
    db.delete(job)
    db.commit()
    return job


# ==========================================
# JOB MATCH CRUD
# ==========================================

def save_job_match(
    db: Session,
    student_id: int,
    resume_id: int,
    job_id: int,
    match_result: dict,
):
    match = models.JobMatch(
        student_id=student_id,
        resume_id=resume_id,
        job_id=job_id,
        match_score=int(match_result.get("match_score", 0)),
        result_json=json.dumps(match_result),
    )
    db.add(match)
    db.commit()
    db.refresh(match)
    return match


def get_latest_job_match(
    db: Session,
    student_id: int,
    job_id: int | None = None,
    resume_id: int | None = None,
):
    query = db.query(models.JobMatch).filter(
        models.JobMatch.student_id == student_id
    )
    if job_id is not None:
        query = query.filter(models.JobMatch.job_id == job_id)
    if resume_id is not None:
        query = query.filter(models.JobMatch.resume_id == resume_id)
    return query.order_by(models.JobMatch.created_at.desc(), models.JobMatch.id.desc()).first()


# =====================================================
# Interview CRUD Operations
# =====================================================

def save_interview(
    db: Session,
    student_id: int,
    resume_id: int,
    job_id: int,
    questions: str,
):
    interview = models.Interview(
        student_id=student_id,
        resume_id=resume_id,
        job_id=job_id,
        questions=questions,
    )

    db.add(interview)
    db.commit()
    db.refresh(interview)
    return interview


def get_interviews(db: Session, student_id: int):
    return (
        db.query(models.Interview)
        .filter(models.Interview.student_id == student_id)
        .order_by(models.Interview.created_at.desc(), models.Interview.id.desc())
        .all()
    )
