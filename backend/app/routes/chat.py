import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.models import Conversation, Message, Recommendation, Student
from app.schemas.schemas import (
    ChatHistoryResponse,
    ChatMessageRequest,
    ChatMessageResponse,
    ChatStartRequest,
    ChatStartResponse,
    MessageOut,
    RecommendationOut,
    StudentProfileOut,
)
from app.workflows.graph import run_university_workflow
from app.workflows.state import (
    compute_completion_percent,
    compute_missing_fields,
    student_to_dict,
)

router = APIRouter(prefix="/api/chat", tags=["Chat"])

INITIAL_GREETING = (
    "Hello! Welcome to University Finder Global. "
    "I'm your AI admission counselor—you can type or tap the microphone to talk with me anytime.\n\n"
    "I'll ask you **10 quick questions one by one** to build your profile, and then present a complete, structured final university overview.\n\n"
    "**Question 1 of 10:** What is your full name?\n\n"
    "*(You can type **skip** anytime if you prefer to skip a question.)*"
)


def _profile_out(student: Student) -> StudentProfileOut:
    data = student_to_dict(student)
    data["completion_percent"] = compute_completion_percent(data)
    data["missing_fields"] = compute_missing_fields(data)
    return StudentProfileOut(**data)


def _load_recommendations(db: Session, student_id: int) -> List[RecommendationOut]:
    recs = (
        db.query(Recommendation)
        .options(joinedload(Recommendation.university))
        .filter(Recommendation.student_id == student_id)
        .order_by(Recommendation.match_score.desc())
        .all()
    )
    return [RecommendationOut.model_validate(r) for r in recs]


@router.post("/start", response_model=ChatStartResponse)
def start_chat(payload: ChatStartRequest, db: Session = Depends(get_db)):
    if payload.chat_id:
        existing = db.query(Conversation).filter(Conversation.chat_id == payload.chat_id).first()
        if existing:
            return ChatStartResponse(
                chat_id=existing.chat_id,
                student_id=existing.student_id,
                greeting=existing.messages[0].message if existing.messages else INITIAL_GREETING,
                messages=[MessageOut.model_validate(m) for m in existing.messages],
                profile=_profile_out(existing.student),
            )

    chat_id = uuid.uuid4().hex
    student = Student(preferred_countries=[], skipped_fields=[])
    db.add(student)
    db.flush()

    conv = Conversation(
        chat_id=chat_id,
        student_id=student.id,
        title="University Discovery Session",
        last_agents=["Conversation Agent"],
    )
    db.add(conv)
    db.flush()

    greeting_msg = Message(
        chat_id=chat_id,
        role="assistant",
        message=INITIAL_GREETING,
        input_mode="text",
        agents_used=["Conversation Agent"],
    )
    db.add(greeting_msg)
    db.commit()
    db.refresh(conv)
    db.refresh(student)

    return ChatStartResponse(
        chat_id=chat_id,
        student_id=student.id,
        greeting=INITIAL_GREETING,
        messages=[MessageOut.model_validate(greeting_msg)],
        profile=_profile_out(student),
    )


@router.post("/message", response_model=ChatMessageResponse)
async def send_message(payload: ChatMessageRequest, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.chat_id == payload.chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found. Start a new chat session.")

    user_msg = Message(
        chat_id=conv.chat_id,
        role="user",
        message=payload.message.strip(),
        input_mode=payload.input_mode,
    )
    db.add(user_msg)
    db.commit()

    recent_messages = (
        db.query(Message)
        .filter(Message.chat_id == conv.chat_id)
        .order_by(Message.created_at.asc(), Message.id.asc())
        .all()
    )
    history = [
        {"role": m.role, "message": m.message, "input_mode": m.input_mode}
        for m in recent_messages[-12:-1]
    ]

    state_input = {
        "chat_id": conv.chat_id,
        "student_id": conv.student_id,
        "user_message": payload.message.strip(),
        "input_mode": payload.input_mode,
        "history": history,
        "profile": student_to_dict(conv.student),
        "agents_used": [],
        "force_discovery": False,
    }

    result = await run_university_workflow(db, state_input)
    reply_text = (result.get("assistant_reply") or "I received your message. Could you tell me a bit more?").strip()
    agents_used = result.get("agents_used") or ["Conversation Agent"]
    intent = result.get("intent") or "collect_profile"
    roadmap = result.get("application_roadmap") or []

    ai_msg = Message(
        chat_id=conv.chat_id,
        role="assistant",
        message=reply_text,
        input_mode=payload.input_mode,
        agents_used=agents_used,
        metadata_json={"intent": intent},
    )
    db.add(ai_msg)
    conv.last_intent = intent
    conv.last_agents = agents_used
    if conv.student.full_name and conv.title == "University Discovery Session":
        conv.title = f"{conv.student.full_name}'s Study Plan"
    db.commit()
    db.refresh(conv.student)

    all_messages = (
        db.query(Message)
        .filter(Message.chat_id == conv.chat_id)
        .order_by(Message.created_at.asc(), Message.id.asc())
        .all()
    )

    return ChatMessageResponse(
        chat_id=conv.chat_id,
        reply=reply_text,
        input_mode=payload.input_mode,
        intent=intent,
        agents_used=agents_used,
        profile=_profile_out(conv.student),
        recommendations=_load_recommendations(db, conv.student_id),
        application_roadmap=roadmap,
        messages=[MessageOut.model_validate(m) for m in all_messages],
        warning=result.get("warning"),
    )


@router.get("/{chat_id}", response_model=ChatHistoryResponse)
def get_chat_history(chat_id: str, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.chat_id == chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return ChatHistoryResponse(
        chat_id=conv.chat_id,
        student_id=conv.student_id,
        title=conv.title,
        messages=[MessageOut.model_validate(m) for m in conv.messages],
        profile=_profile_out(conv.student),
        recommendations=_load_recommendations(db, conv.student_id),
        last_agents=list(conv.last_agents or []),
    )


@router.delete("/{chat_id}")
def clear_chat(chat_id: str, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.chat_id == chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return {"status": "deleted", "chat_id": chat_id}


@router.get("/{chat_id}/profile", response_model=StudentProfileOut)
def get_chat_profile(chat_id: str, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.chat_id == chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return _profile_out(conv.student)


@router.get("/{chat_id}/recommendations", response_model=List[RecommendationOut])
def get_chat_recommendations(chat_id: str, db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.chat_id == chat_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return _load_recommendations(db, conv.student_id)
