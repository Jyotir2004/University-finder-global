from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.models import Conversation, Recommendation
from app.schemas.schemas import GenerateRecommendationsRequest, RecommendationOut
from app.workflows.graph import run_university_workflow
from app.workflows.state import student_to_dict

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])


@router.post("/generate")
async def generate_recommendations(
    payload: GenerateRecommendationsRequest,
    db: Session = Depends(get_db),
):
    conv = db.query(Conversation).filter(Conversation.chat_id == payload.chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    state_input = {
        "chat_id": conv.chat_id,
        "student_id": conv.student_id,
        "user_message": "Generate personalized university recommendations based on my profile.",
        "input_mode": "text",
        "history": [],
        "profile": student_to_dict(conv.student),
        "force_discovery": True,
        "agents_used": [],
    }
    result = await run_university_workflow(db, state_input)
    recs = (
        db.query(Recommendation)
        .options(joinedload(Recommendation.university))
        .filter(Recommendation.student_id == conv.student_id)
        .order_by(Recommendation.match_score.desc())
        .limit(payload.limit)
        .all()
    )
    return {
        "chat_id": conv.chat_id,
        "agents_used": result.get("agents_used", []),
        "summary": result.get("assistant_reply"),
        "recommendations": [RecommendationOut.model_validate(r) for r in recs],
        "application_roadmap": result.get("application_roadmap", []),
        "warning": result.get("warning"),
    }
