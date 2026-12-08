from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import crud
import schemas
from database import get_db
from dependencies import get_current_user
from security import hash_password

router = APIRouter(
    prefix="/students",
    tags=["Students"],
)


@router.post("/", response_model=schemas.StudentResponse, status_code=201)
def register_student(
    student: schemas.StudentCreate,
    db: Session = Depends(get_db),
):
    """Register a new student with unique email validation and password hashing."""
    name = student.name.strip()
    email = student.email.strip().lower()
    if not name or not email or "@" not in email:
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid name and email address.",
        )

    existing = crud.get_student_by_email(db, email)
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Email is already registered.",
        )

    clean_payload = schemas.StudentCreate(
        name=name,
        email=email,
        password=student.password,
    )
    return crud.create_student(db, clean_payload)


@router.get("/", response_model=list[schemas.StudentResponse])
def get_students(
    current_user=Depends(get_current_user),
):
    """Return the authenticated student's record."""
    return [current_user]


@router.get("/me", response_model=schemas.StudentResponse)
def get_current_student_profile(
    current_user=Depends(get_current_user),
):
    """Retrieve profile of the currently logged-in student."""
    return current_user


@router.put("/me", response_model=schemas.StudentResponse)
def update_current_student_profile(
    student_update: schemas.StudentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Update profile or password of the currently logged-in student."""
    if student_update.name is not None:
        cleaned_name = student_update.name.strip()
        if not cleaned_name:
            raise HTTPException(status_code=400, detail="Name cannot be blank.")
        current_user.name = cleaned_name

    if student_update.email is not None:
        cleaned_email = student_update.email.strip().lower()
        if not cleaned_email or "@" not in cleaned_email:
            raise HTTPException(status_code=400, detail="Invalid email address.")
        if cleaned_email != current_user.email.lower():
            existing = crud.get_student_by_email(db, cleaned_email)
            if existing and existing.id != current_user.id:
                raise HTTPException(
                    status_code=400,
                    detail="Email is already registered by another account.",
                )
            current_user.email = cleaned_email

    if student_update.password is not None:
        current_user.password = hash_password(student_update.password)

    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/{student_id}", response_model=schemas.StudentResponse)
def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Retrieve own student record by ID."""
    if student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this profile.")

    student = crud.get_student(db, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/{student_id}", response_model=schemas.StudentResponse)
def update_student(
    student_id: int,
    student: schemas.StudentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Update own student profile by ID."""
    if student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to modify this profile.")
    return update_current_student_profile(student, db, current_user)


@router.delete("/{student_id}")
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Delete own student account and all associated records."""
    if student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this profile.")

    deleted_student = crud.delete_student(db, student_id)
    if deleted_student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    return {"message": "Student deleted successfully."}
