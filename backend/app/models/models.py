from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=True)
    email = Column(String(255), nullable=True, index=True)
    current_country = Column(String(120), nullable=True)
    qualification = Column(String(200), nullable=True)
    cgpa = Column(String(80), nullable=True)
    cgpa_numeric = Column(Float, nullable=True)
    desired_degree = Column(String(120), nullable=True)
    academic_domain = Column(String(200), nullable=True, index=True)
    specialization = Column(String(200), nullable=True)
    preferred_countries = Column(JSON, nullable=True, default=list)
    max_tuition_budget = Column(Float, nullable=True)
    budget = Column(Float, nullable=True)
    budget_currency = Column(String(10), nullable=True, default="USD")
    language_test = Column(String(255), nullable=True)
    entrance_exam = Column(String(255), nullable=True)
    university_type = Column(String(100), nullable=True)
    scholarship_required = Column(String(100), nullable=True)
    intake = Column(String(100), nullable=True)
    career_objectives = Column(Text, nullable=True)
    skipped_fields = Column(JSON, nullable=True, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    conversations = relationship("Conversation", back_populates="student", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="student", cascade="all, delete-orphan")
    applications = relationship("Application", back_populates="student", cascade="all, delete-orphan")


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    chat_id = Column(String(64), unique=True, nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=True)
    last_intent = Column(String(100), nullable=True)
    last_agents = Column(JSON, nullable=True, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    student = relationship("Student", back_populates="conversations")
    messages = relationship(
        "Message",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="Message.created_at.asc(), Message.id.asc()",
    )


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    chat_id = Column(String(64), ForeignKey("conversations.chat_id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(32), nullable=False)
    message = Column(Text, nullable=False)
    input_mode = Column(String(20), nullable=False, default="text")
    agents_used = Column(JSON, nullable=True)
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    conversation = relationship("Conversation", back_populates="messages")

    __table_args__ = (
        Index("ix_messages_chat_created", "chat_id", "created_at"),
    )


class University(Base):
    __tablename__ = "universities"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(300), nullable=False, index=True)
    country = Column(String(120), nullable=False, index=True)
    alpha_two_code = Column(String(8), nullable=True)
    state_province = Column(String(150), nullable=True)
    city = Column(String(150), nullable=True, index=True)
    domain = Column(String(255), nullable=True)
    website = Column(String(500), nullable=True)
    image_url = Column(String(1000), nullable=True)
    description = Column(Text, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    address = Column(String(500), nullable=True)
    place_id = Column(String(255), nullable=True)
    google_maps_url = Column(String(1000), nullable=True)
    university_type = Column(String(100), nullable=True)
    academic_domains = Column(JSON, nullable=True, default=list)
    data_source = Column(String(150), nullable=False, default="hipo_university_api")
    source_url = Column(String(500), nullable=True)
    last_verified_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    courses = relationship("Course", back_populates="university", cascade="all, delete-orphan")
    scholarships = relationship("Scholarship", back_populates="university", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="university", cascade="all, delete-orphan")
    applications = relationship("Application", back_populates="university", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint("name", "country", name="uq_university_name_country"),
        Index("ix_university_country_name", "country", "name"),
    )


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"), nullable=False, index=True)
    course_name = Column(String(300), nullable=False)
    degree_level = Column(String(100), nullable=True, index=True)
    specialization = Column(String(200), nullable=True, index=True)
    tuition_fee = Column(Float, nullable=True)
    currency = Column(String(10), nullable=True, default="USD")
    is_fee_estimated = Column(Integer, nullable=False, default=1)
    duration = Column(String(100), nullable=True)
    eligibility_summary = Column(Text, nullable=True)
    source_url = Column(String(500), nullable=True)
    data_source = Column(String(150), nullable=True)
    last_verified_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    university = relationship("University", back_populates="courses")


class Scholarship(Base):
    __tablename__ = "scholarships"

    id = Column(Integer, primary_key=True, index=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"), nullable=True, index=True)
    name = Column(String(300), nullable=False, index=True)
    country = Column(String(120), nullable=True, index=True)
    amount = Column(String(200), nullable=True)
    scholarship_type = Column(String(100), nullable=True)
    eligibility = Column(Text, nullable=True)
    deadline = Column(String(120), nullable=True)
    official_url = Column(String(1000), nullable=True)
    is_verified = Column(Integer, nullable=False, default=0)
    data_source = Column(String(150), nullable=True)
    last_verified_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    university = relationship("University", back_populates="scholarships")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    chat_id = Column(String(64), nullable=True, index=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"), nullable=False, index=True)
    match_score = Column(Float, nullable=False, default=0.0)
    tier = Column(String(50), nullable=True)
    eligibility_status = Column(String(120), nullable=True)
    recommendation_reason = Column(Text, nullable=True)
    strengths = Column(JSON, nullable=True, default=list)
    limitations = Column(JSON, nullable=True, default=list)
    matched_courses = Column(JSON, nullable=True, default=list)
    estimated_annual_tuition = Column(String(120), nullable=True)
    estimated_living_cost = Column(String(120), nullable=True)
    estimated_total_cost = Column(String(120), nullable=True)
    is_cost_estimated = Column(Integer, nullable=False, default=1)
    budget_fit = Column(String(80), nullable=True)
    scholarship_highlights = Column(JSON, nullable=True, default=list)
    application_roadmap = Column(JSON, nullable=True, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    student = relationship("Student", back_populates="recommendations")
    university = relationship("University", back_populates="recommendations")

    __table_args__ = (
        Index("ix_recommendations_student_score", "student_id", "match_score"),
    )


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    university_id = Column(Integer, ForeignKey("universities.id", ondelete="CASCADE"), nullable=False, index=True)
    program_name = Column(String(300), nullable=True)
    intake = Column(String(100), nullable=True)
    status = Column(String(60), nullable=False, default="shortlisted")
    deadline = Column(String(100), nullable=True)
    checklist = Column(JSON, nullable=True, default=list)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    student = relationship("Student", back_populates="applications")
    university = relationship("University", back_populates="applications")
