from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.models import Conversation, Recommendation, University
from app.schemas.schemas import (
    UniversityCompareRequest,
    UniversityDetailOut,
    UniversityListResponse,
    UniversityOut,
    UniversityRefineRequest,
)
from app.services.llm_service import llm_service
from app.services.university_service import (
    ACADEMIC_DOMAIN_KEYWORDS,
    GLOBAL_COUNTRIES,
    university_service,
)
from app.workflows.graph import run_university_workflow
from app.workflows.state import student_to_dict

router = APIRouter(prefix="/api/universities", tags=["Universities"])


@router.get("/meta")
def get_university_meta(db: Session = Depends(get_db)):
    db_countries = [
        row[0]
        for row in db.query(University.country).distinct().order_by(University.country.asc()).all()
        if row[0]
    ]
    countries = list(dict.fromkeys(GLOBAL_COUNTRIES + db_countries))
    return {
        "countries": countries,
        "domains": ACADEMIC_DOMAIN_KEYWORDS,
        "cached_count": db.query(func.count(University.id)).scalar() or 0,
    }


@router.get("/global", response_model=UniversityListResponse)
async def get_global_universities(
    limit: int = Query(default=24, ge=1, le=100),
    country: Optional[str] = Query(default=None),
    domain: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    unis, sources, warning = await university_service.ensure_global_seed(db, min_count=18)

    if country:
        c_low = country.strip().lower()
        unis = [u for u in unis if c_low in u.country.lower()]
    if domain:
        d_low = domain.strip().lower()
        filtered = [
            u for u in unis
            if any(d_low in (d or "").lower() for d in (u.academic_domains or []))
            or d_low in (u.name or "").lower()
            or d_low in (u.description or "").lower()
        ]
        if filtered:
            unis = filtered

    countries = sorted({u.country for u in unis if u.country})
    return UniversityListResponse(
        items=[UniversityOut.model_validate(u) for u in unis[:limit]],
        total=len(unis),
        sources=sources,
        countries=countries,
        warning=warning,
    )


@router.get("/search", response_model=UniversityListResponse)
async def search_universities(
    q: Optional[str] = Query(default=None, alias="q"),
    country: Optional[str] = Query(default=None),
    domain: Optional[str] = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    live: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    rows, sources, warning = await university_service.search_universities(
        db=db,
        query=q,
        country=country,
        domain=domain,
        limit=limit,
        fetch_live=live,
    )
    countries = sorted({u.country for u in rows if u.country})
    return UniversityListResponse(
        items=[UniversityOut.model_validate(u) for u in rows],
        total=len(rows),
        sources=sources,
        countries=countries,
        warning=warning,
    )


@router.post("/compare")
async def compare_universities(
    payload: UniversityCompareRequest,
    db: Session = Depends(get_db),
):
    unis = (
        db.query(University)
        .options(joinedload(University.courses), joinedload(University.scholarships))
        .filter(University.id.in_(payload.university_ids))
        .all()
    )
    if len(unis) < 2:
        raise HTTPException(status_code=404, detail="Please select at least 2 valid universities to compare.")

    rec_map = {}
    if payload.chat_id:
        conv = db.query(Conversation).filter(Conversation.chat_id == payload.chat_id).first()
        if conv:
            recs = (
                db.query(Recommendation)
                .filter(
                    Recommendation.student_id == conv.student_id,
                    Recommendation.university_id.in_(payload.university_ids),
                )
                .all()
            )
            rec_map = {r.university_id: r for r in recs}

    comparison_items: List[dict] = []
    for u in unis:
        r = rec_map.get(u.id)
        comparison_items.append(
            {
                "university": UniversityOut.model_validate(u).model_dump(),
                "courses_count": len(u.courses),
                "sample_courses": [
                    {
                        "course_name": c.course_name,
                        "degree_level": c.degree_level,
                        "tuition_fee": c.tuition_fee,
                        "currency": c.currency,
                        "is_fee_estimated": bool(c.is_fee_estimated),
                        "duration": c.duration,
                    }
                    for c in u.courses[:3]
                ],
                "scholarships_count": len(u.scholarships),
                "scholarships": [
                    {"name": s.name, "amount": s.amount, "official_url": s.official_url}
                    for s in u.scholarships[:2]
                ],
                "match_score": r.match_score if r else None,
                "tier": r.tier if r else None,
                "eligibility_status": r.eligibility_status if r else "Check official requirements",
                "estimated_annual_tuition": r.estimated_annual_tuition if r else "Not yet estimated",
                "estimated_living_cost": r.estimated_living_cost if r else "Not yet estimated",
                "estimated_total_cost": r.estimated_total_cost if r else "Not yet estimated",
                "budget_fit": r.budget_fit if r else None,
                "strengths": r.strengths if r else [],
                "limitations": r.limitations if r else [],
            }
        )

    ai_summary = None
    if llm_service.is_configured:
        names = ", ".join(f"{u.name} ({u.country})" for u in unis)
        ai_summary = await llm_service.acomplete_text(
            "You are a concise university comparison advisor. Compare key differences, tuition landscape, strengths, and who each university suits best. Never guarantee admission or invent exact fees.",
            f"Compare these universities for an international student: {names}. Keep it under 150 words.",
            temperature=0.3,
        )

    return {
        "items": comparison_items,
        "ai_summary": ai_summary,
    }


@router.post("/refine")
async def refine_universities(
    payload: UniversityRefineRequest,
    db: Session = Depends(get_db),
):
    conv = db.query(Conversation).filter(Conversation.chat_id == payload.chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    profile = student_to_dict(conv.student)
    result = await run_university_workflow(
        db,
        {
            "chat_id": conv.chat_id,
            "student_id": conv.student_id,
            "user_message": payload.instruction,
            "input_mode": "text",
            "history": [],
            "profile": profile,
            "force_discovery": True,
            "agents_used": [],
        },
    )
    return {
        "chat_id": conv.chat_id,
        "reply": result.get("assistant_reply"),
        "agents_used": result.get("agents_used", []),
        "recommendations": result.get("recommendations", []),
    }


@router.get("/{university_id}", response_model=UniversityDetailOut)
async def get_university_detail(university_id: int, db: Session = Depends(get_db)):
    uni = (
        db.query(University)
        .options(joinedload(University.courses), joinedload(University.scholarships))
        .filter(University.id == university_id)
        .first()
    )
    if not uni:
        raise HTTPException(status_code=404, detail="University not found.")
    if not uni.image_url or not uni.description:
        await university_service.enrich_university_media(db, [uni], max_count=1)
        db.refresh(uni)
    return UniversityDetailOut.model_validate(uni)
