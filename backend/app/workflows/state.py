from typing import Any, Dict, List, Optional, TypedDict

PROFILE_FIELDS = [
    ("full_name", "What is your full name?"),
    ("current_country", "Which country are you currently studying or living in?"),
    ("qualification", "What is your highest academic qualification (e.g., High School, Bachelor's in CS)?"),
    ("cgpa", "What is your academic percentage or CGPA?"),
    ("desired_degree", "Which degree level do you want to pursue (e.g., Bachelor's, Master's, PhD)?"),
    ("academic_domain", "Which academic domain interests you most (e.g., AI, Computer Science, Medicine, Business, Law)?"),
    ("preferred_countries", "Which countries would you prefer to study in (or 'anywhere worldwide')?"),
    ("budget", "What is your approximate total annual budget in USD (tuition + living, or say skip)?"),
    ("specialization", "Do you have a preferred specialization within your field?"),
    ("language_test", "Do you have any IELTS, TOEFL, Duolingo, GRE, or GMAT scores?"),
    ("max_tuition_budget", "What is the maximum annual tuition fee you're comfortable with (USD)?"),
    ("university_type", "Do you prefer public, private, or are you open to both types of universities?"),
    ("scholarship_required", "Will you need scholarship or financial aid support?"),
    ("intake", "Which intake are you targeting (e.g., Fall 2027, Spring 2028)?"),
    ("career_objectives", "What are your long-term career goals after graduating?"),
]

CORE_DISCOVERY_FIELDS = [
    "full_name",
    "current_country",
    "qualification",
    "cgpa",
    "desired_degree",
    "academic_domain",
    "preferred_countries",
    "budget",
    "language_test",
    "intake",
]

PRIORITY_FIELDS = list(CORE_DISCOVERY_FIELDS)

FIELD_LABELS = {
    "full_name": "Full Name",
    "current_country": "Current Country",
    "qualification": "Highest Qualification",
    "cgpa": "CGPA / Percentage",
    "desired_degree": "Desired Degree",
    "academic_domain": "Academic Domain",
    "preferred_countries": "Preferred Countries",
    "budget": "Annual Budget (USD)",
    "language_test": "Language / Exam Scores",
    "intake": "Target Intake",
    "specialization": "Specialization",
    "max_tuition_budget": "Max Tuition Budget",
    "university_type": "University Type",
    "scholarship_required": "Scholarship Need",
    "career_objectives": "Career Goals",
}


def _is_filled(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, list):
        return len(value) > 0
    return True


def compute_missing_fields(profile: Dict[str, Any]) -> List[str]:
    skipped = set(profile.get("skipped_fields") or [])
    missing: List[str] = []
    for field, _ in PROFILE_FIELDS:
        if field in skipped:
            continue
        if not _is_filled(profile.get(field)):
            missing.append(field)
    return missing


def compute_completion_percent(profile: Dict[str, Any]) -> int:
    skipped = set(profile.get("skipped_fields") or [])
    total = len(PROFILE_FIELDS)
    done = 0
    for field, _ in PROFILE_FIELDS:
        if field in skipped or _is_filled(profile.get(field)):
            done += 1
    return int(round((done / total) * 100)) if total else 0


def compute_missing_required_fields(profile: Dict[str, Any]) -> List[str]:
    skipped = set(profile.get("skipped_fields") or [])
    missing: List[str] = []
    for field in CORE_DISCOVERY_FIELDS:
        if field in skipped:
            continue
        if not _is_filled(profile.get(field)):
            missing.append(field)
    return missing


def has_sufficient_discovery_info(profile: Dict[str, Any]) -> bool:
    return len(compute_missing_required_fields(profile)) == 0


def student_to_dict(student: Any) -> Dict[str, Any]:
    return {
        "id": student.id,
        "full_name": student.full_name,
        "email": student.email,
        "current_country": student.current_country,
        "qualification": student.qualification,
        "cgpa": student.cgpa,
        "cgpa_numeric": student.cgpa_numeric,
        "desired_degree": student.desired_degree,
        "academic_domain": student.academic_domain,
        "specialization": student.specialization,
        "preferred_countries": list(student.preferred_countries or []),
        "max_tuition_budget": student.max_tuition_budget,
        "budget": student.budget,
        "budget_currency": student.budget_currency or "USD",
        "language_test": student.language_test,
        "entrance_exam": student.entrance_exam,
        "university_type": student.university_type,
        "scholarship_required": student.scholarship_required,
        "intake": student.intake,
        "career_objectives": student.career_objectives,
        "skipped_fields": list(student.skipped_fields or []),
    }


def apply_profile_updates(student: Any, updates: Dict[str, Any], skipped_add: Optional[List[str]] = None) -> List[str]:
    changed: List[str] = []
    allowed_fields = {
        "full_name",
        "email",
        "current_country",
        "qualification",
        "cgpa",
        "cgpa_numeric",
        "desired_degree",
        "academic_domain",
        "specialization",
        "preferred_countries",
        "max_tuition_budget",
        "budget",
        "budget_currency",
        "language_test",
        "entrance_exam",
        "university_type",
        "scholarship_required",
        "intake",
        "career_objectives",
    }

    for key, val in (updates or {}).items():
        if key not in allowed_fields or val is None:
            continue
        if isinstance(val, str) and not val.strip():
            continue
        if key == "preferred_countries":
            if isinstance(val, str):
                val = [v.strip() for v in val.split(",") if v.strip()]
            if not isinstance(val, list) or not val:
                continue
        if key in ("budget", "max_tuition_budget", "cgpa_numeric"):
            try:
                val = float(str(val).replace(",", "").replace("$", "").strip())
            except (ValueError, TypeError):
                continue

        if getattr(student, key) != val:
            setattr(student, key, val)
            changed.append(key)

    if skipped_add:
        current_skipped = list(student.skipped_fields or [])
        for field in skipped_add:
            if field in allowed_fields and field not in current_skipped:
                current_skipped.append(field)
        student.skipped_fields = current_skipped

    return changed


class UniversityState(TypedDict, total=False):
    chat_id: str
    student_id: int
    user_message: str
    input_mode: str
    history: List[Dict[str, str]]
    profile: Dict[str, Any]
    updated_fields: List[str]
    skipped_add: List[str]
    missing_fields: List[str]
    intent: str
    sufficient_info: bool
    force_discovery: bool
    next_question: str
    assistant_reply: str
    agents_used: List[str]
    universities: List[Dict[str, Any]]
    course_matches: Dict[int, List[Dict[str, Any]]]
    eligibility_results: Dict[int, Dict[str, Any]]
    scholarship_results: Dict[int, List[Dict[str, Any]]]
    budget_results: Dict[int, Dict[str, Any]]
    location_results: Dict[int, Dict[str, Any]]
    recommendations: List[Dict[str, Any]]
    application_roadmap: List[Dict[str, Any]]
    warning: Optional[str]
