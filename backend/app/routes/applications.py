from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.models import Application, Conversation, Student, University
from app.schemas.schemas import ApplicationCreate, ApplicationOut, ApplicationUpdate

router = APIRouter(prefix="/api/applications", tags=["Applications"])

DEFAULT_CHECKLIST = [
    {"task": "Verify program prerequisites on official website", "done": False},
    {"task": "Prepare academic transcripts", "done": False},
    {"task": "Complete English proficiency test (IELTS/TOEFL)", "done": False},
    {"task": "Draft Statement of Purpose (SOP)", "done": False},
    {"task": "Request Letters of Recommendation (LOR)", "done": False},
    {"task": "Submit application before deadline", "done": False},
]


@router.get("", response_model=List[ApplicationOut])
def list_applications(
    chat_id: Optional[str] = Query(default=None),
    student_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(Application).options(joinedload(Application.university))
    if chat_id:
        conv = db.query(Conversation).filter(Conversation.chat_id == chat_id).first()
        if not conv:
            return []
        q = q.filter(Application.student_id == conv.student_id)
    elif student_id:
        q = q.filter(Application.student_id == student_id)
    rows = q.order_by(Application.updated_at.desc()).all()
    return [ApplicationOut.model_validate(r) for r in rows]


@router.post("", response_model=ApplicationOut)
def create_application(payload: ApplicationCreate, db: Session = Depends(get_db)):
    student_id = payload.student_id
    if payload.chat_id and not student_id:
        conv = db.query(Conversation).filter(Conversation.chat_id == payload.chat_id).first()
        if conv:
            student_id = conv.student_id
    if not student_id:
        student = db.query(Student).order_by(Student.id.desc()).first()
        if not student:
            student = Student(preferred_countries=[], skipped_fields=[])
            db.add(student)
            db.flush()
        student_id = student.id

    uni = db.query(University).filter(University.id == payload.university_id).first()
    if not uni:
        raise HTTPException(status_code=404, detail="University not found.")

    existing = (
        db.query(Application)
        .filter(Application.student_id == student_id, Application.university_id == uni.id)
        .first()
    )
    if existing:
        if payload.program_name:
            existing.program_name = payload.program_name
        if payload.intake:
            existing.intake = payload.intake
        if payload.deadline:
            existing.deadline = payload.deadline
        if payload.notes:
            existing.notes = payload.notes
        existing.status = payload.status or existing.status
        db.commit()
        db.refresh(existing)
        return ApplicationOut.model_validate(existing)

    app_row = Application(
        student_id=student_id,
        university_id=uni.id,
        program_name=payload.program_name,
        intake=payload.intake,
        status=payload.status or "shortlisted",
        deadline=payload.deadline,
        checklist=payload.checklist if payload.checklist else [dict(item) for item in DEFAULT_CHECKLIST],
        notes=payload.notes,
    )
    db.add(app_row)
    db.commit()
    db.refresh(app_row)
    row = (
        db.query(Application)
        .options(joinedload(Application.university))
        .filter(Application.id == app_row.id)
        .first()
    )
    return ApplicationOut.model_validate(row)


@router.patch("/{application_id}", response_model=ApplicationOut)
def update_application(application_id: int, payload: ApplicationUpdate, db: Session = Depends(get_db)):
    row = (
        db.query(Application)
        .options(joinedload(Application.university))
        .filter(Application.id == application_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Application not found.")
    for field in ("program_name", "intake", "status", "deadline", "checklist", "notes"):
        val = getattr(payload, field)
        if val is not None:
            setattr(row, field, val)
    db.commit()
    db.refresh(row)
    return ApplicationOut.model_validate(row)


@router.delete("/{application_id}")
def delete_application(application_id: int, db: Session = Depends(get_db)):
    row = db.query(Application).filter(Application.id == application_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Application not found.")
    db.delete(row)
    db.commit()
    return {"status": "deleted", "id": application_id}
