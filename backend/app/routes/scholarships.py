from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.models import Scholarship, University
from app.schemas.schemas import ScholarshipOut

router = APIRouter(prefix="/api/scholarships", tags=["Scholarships"])


@router.get("", response_model=List[ScholarshipOut])
def list_scholarships(
    q: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    scholarship_type: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Scholarship).options(joinedload(Scholarship.university))
    if country:
        query = query.filter(func.lower(func.coalesce(Scholarship.country, "")).like(f"%{country.strip().lower()}%"))
    if scholarship_type:
        query = query.filter(func.lower(func.coalesce(Scholarship.scholarship_type, "")) == scholarship_type.strip().lower())
    if q:
        like = f"%{q.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(Scholarship.name).like(like),
                func.lower(func.coalesce(Scholarship.eligibility, "")).like(like),
                func.lower(func.coalesce(Scholarship.country, "")).like(like),
            )
        )

    rows = query.order_by(Scholarship.last_verified_at.desc()).limit(limit).all()
    results: List[ScholarshipOut] = []
    for s in rows:
        item = ScholarshipOut.model_validate(s)
        item.university_name = s.university.name if s.university else None
        results.append(item)
    return results
