from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    university_id: int
    course_name: str
    degree_level: Optional[str] = None
    specialization: Optional[str] = None
    tuition_fee: Optional[float] = None
    currency: Optional[str] = "USD"
    is_fee_estimated: int = 1
    duration: Optional[str] = None
    eligibility_summary: Optional[str] = None
    source_url: Optional[str] = None
    data_source: Optional[str] = None
    last_verified_at: Optional[datetime] = None


class ScholarshipOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    university_id: Optional[int] = None
    university_name: Optional[str] = None
    name: str
    country: Optional[str] = None
    amount: Optional[str] = None
    scholarship_type: Optional[str] = None
    eligibility: Optional[str] = None
    deadline: Optional[str] = None
    official_url: Optional[str] = None
    is_verified: int = 0
    data_source: Optional[str] = None
    last_verified_at: Optional[datetime] = None


class UniversityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    country: str
    alpha_two_code: Optional[str] = None
    state_province: Optional[str] = None
    city: Optional[str] = None
    domain: Optional[str] = None
    website: Optional[str] = None
    image_url: Optional[str] = None
    description: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    place_id: Optional[str] = None
    google_maps_url: Optional[str] = None
    university_type: Optional[str] = None
    academic_domains: Optional[List[str]] = None
    data_source: str
    source_url: Optional[str] = None
    last_verified_at: Optional[datetime] = None


class UniversityDetailOut(UniversityOut):
    courses: List[CourseOut] = Field(default_factory=list)
    scholarships: List[ScholarshipOut] = Field(default_factory=list)


class UniversityListResponse(BaseModel):
    items: List[UniversityOut]
    total: int
    sources: List[str] = Field(default_factory=list)
    countries: List[str] = Field(default_factory=list)
    warning: Optional[str] = None


class UniversityCompareRequest(BaseModel):
    university_ids: List[int] = Field(..., min_length=2, max_length=5)
    chat_id: Optional[str] = None


class UniversityRefineRequest(BaseModel):
    chat_id: str
    instruction: str


class StudentProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: Optional[str] = None
    email: Optional[str] = None
    current_country: Optional[str] = None
    qualification: Optional[str] = None
    cgpa: Optional[str] = None
    cgpa_numeric: Optional[float] = None
    desired_degree: Optional[str] = None
    academic_domain: Optional[str] = None
    specialization: Optional[str] = None
    preferred_countries: Optional[List[str]] = Field(default_factory=list)
    max_tuition_budget: Optional[float] = None
    budget: Optional[float] = None
    budget_currency: Optional[str] = "USD"
    language_test: Optional[str] = None
    entrance_exam: Optional[str] = None
    university_type: Optional[str] = None
    scholarship_required: Optional[str] = None
    intake: Optional[str] = None
    career_objectives: Optional[str] = None
    skipped_fields: Optional[List[str]] = Field(default_factory=list)
    completion_percent: int = 0
    missing_fields: List[str] = Field(default_factory=list)


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chat_id: str
    role: str
    message: str
    input_mode: str = "text"
    agents_used: Optional[List[str]] = None
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: datetime


class ChatStartRequest(BaseModel):
    chat_id: Optional[str] = None


class ChatStartResponse(BaseModel):
    chat_id: str
    student_id: int
    greeting: str
    messages: List[MessageOut]
    profile: StudentProfileOut


class ChatMessageRequest(BaseModel):
    chat_id: str = Field(..., min_length=1, max_length=64)
    message: str = Field(..., min_length=1, max_length=4000)
    input_mode: str = Field(default="text", pattern="^(text|voice)$")


class RecommendationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    chat_id: Optional[str] = None
    university_id: int
    university: Optional[UniversityOut] = None
    match_score: float
    tier: Optional[str] = None
    eligibility_status: Optional[str] = None
    recommendation_reason: Optional[str] = None
    strengths: Optional[List[str]] = Field(default_factory=list)
    limitations: Optional[List[str]] = Field(default_factory=list)
    matched_courses: Optional[List[Dict[str, Any]]] = Field(default_factory=list)
    estimated_annual_tuition: Optional[str] = None
    estimated_living_cost: Optional[str] = None
    estimated_total_cost: Optional[str] = None
    is_cost_estimated: int = 1
    budget_fit: Optional[str] = None
    scholarship_highlights: Optional[List[Dict[str, Any]]] = Field(default_factory=list)
    application_roadmap: Optional[List[Dict[str, Any]]] = Field(default_factory=list)
    created_at: datetime


class ChatMessageResponse(BaseModel):
    chat_id: str
    reply: str
    input_mode: str
    intent: str
    agents_used: List[str]
    profile: StudentProfileOut
    recommendations: List[RecommendationOut] = Field(default_factory=list)
    application_roadmap: List[Dict[str, Any]] = Field(default_factory=list)
    messages: List[MessageOut] = Field(default_factory=list)
    warning: Optional[str] = None


class ChatHistoryResponse(BaseModel):
    chat_id: str
    student_id: int
    title: Optional[str] = None
    messages: List[MessageOut]
    profile: StudentProfileOut
    recommendations: List[RecommendationOut] = Field(default_factory=list)
    last_agents: List[str] = Field(default_factory=list)


class GenerateRecommendationsRequest(BaseModel):
    chat_id: str
    limit: int = Field(default=6, ge=1, le=12)


class TextToSpeechRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=3500)
    voice_id: Optional[str] = None


class SpeechToTextResponse(BaseModel):
    text: str
    language_code: Optional[str] = None
    provider: str = "elevenlabs_scribe"


class MapLocationResponse(BaseModel):
    university: Optional[str] = None
    country: Optional[str] = None
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    place_id: Optional[str] = None
    google_maps_url: Optional[str] = None
    rating: Optional[float] = None
    reviews: Optional[int] = None
    data_source: str
    warning: Optional[str] = None


class NearbyPlace(BaseModel):
    title: str
    address: Optional[str] = None
    category: Optional[str] = None
    rating: Optional[float] = None
    reviews: Optional[int] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    google_maps_url: Optional[str] = None
    data_source: str


class NearbyResponse(BaseModel):
    university: str
    query: str
    places: List[NearbyPlace] = Field(default_factory=list)
    data_source: str
    warning: Optional[str] = None


class AreaUniversityItem(BaseModel):
    id: Optional[int] = None
    name: str
    country: Optional[str] = None
    city: Optional[str] = None
    state_province: Optional[str] = None
    address: Optional[str] = None
    latitude: float
    longitude: float
    place_id: Optional[str] = None
    website: Optional[str] = None
    image_url: Optional[str] = None
    rating: Optional[float] = None
    reviews: Optional[int] = None
    university_type: Optional[str] = None
    google_maps_url: Optional[str] = None
    data_source: str


class AreaUniversitiesResponse(BaseModel):
    area_label: str
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    latitude: float
    longitude: float
    zoom: int
    universities: List[AreaUniversityItem] = Field(default_factory=list)
    data_source: str
    warning: Optional[str] = None


class ApplicationCreate(BaseModel):
    chat_id: Optional[str] = None
    student_id: Optional[int] = None
    university_id: int
    program_name: Optional[str] = None
    intake: Optional[str] = None
    status: str = Field(default="shortlisted")
    deadline: Optional[str] = None
    checklist: Optional[List[Dict[str, Any]]] = Field(default_factory=list)
    notes: Optional[str] = None


class ApplicationUpdate(BaseModel):
    program_name: Optional[str] = None
    intake: Optional[str] = None
    status: Optional[str] = None
    deadline: Optional[str] = None
    checklist: Optional[List[Dict[str, Any]]] = None
    notes: Optional[str] = None


class ApplicationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    university_id: int
    university: Optional[UniversityOut] = None
    program_name: Optional[str] = None
    intake: Optional[str] = None
    status: str
    deadline: Optional[str] = None
    checklist: Optional[List[Dict[str, Any]]] = Field(default_factory=list)
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
