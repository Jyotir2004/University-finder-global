# University Finder Global

**Agentic AI-Powered Global University Discovery & Admission Assistant**

University Finder Global is a full-stack multi-agent platform that lets students explore real universities worldwide right away, then chat or speak naturally with a 9-agent LangGraph AI counselor powered by Groq Llama models and ElevenLabs Voice AI.

---

## Architecture

- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS, Axios, React Router, React Leaflet, Lucide icons.
- **Backend (`backend/`)**: FastAPI, SQLAlchemy ORM (SQLite), Pydantic v2, async HTTPX.
- **Multi-Agent AI (`backend/app/workflows/`)**: LangGraph `StateGraph` with conditional intent-based routing across 9 specialized agents:
  1. Conversation Agent (natural profile extraction, 1 question at a time, skip/change support)
  2. University Discovery Agent (Hipo University API + API Ninjas + SQLite cache + deduplication)
  3. Course Matching Agent
  4. Eligibility Agent (never guarantees admission)
  5. Scholarship Agent
  6. Budget Analysis Agent (clearly distinguishes estimates from verified fees)
  7. Location Agent (SerpApi Google Maps with labeled OpenStreetMap Nominatim fallback)
  8. Recommendation Agent (reach / match / safer shortlist persisted in SQLite)
  9. Application Planner Agent (tailored timelines & document checklists)
- **Voice AI**: ElevenLabs Scribe Speech-to-Text (`POST /api/audio/speech-to-text`) + ElevenLabs Multilingual Text-to-Speech (`POST /api/audio/text-to-speech`). Text and voice share the exact same persistent `chat_id` state.
- **Maps**: SerpApi Google Maps (`GET /api/maps/university-location`, `/api/maps/nearby`, `/api/maps/directions`) with React Leaflet interactive pins.

---

## Prerequisites

- Python 3.11+ (tested on Python 3.14)
- Node.js 18+ and npm

---

## Setup & Running Locally

### 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env   # Fill in your API keys (already pre-populated if configured)
uvicorn app.main:app --reload --port 8000
```

API docs are available at `http://localhost:8000/docs`.

### 2. Frontend Setup

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:8000`.

---

## Environment Variables (`backend/.env`)

| Variable | Purpose | Required |
|---|---|---|
| `GROQ_API_KEY` | Powers LangGraph agents via Groq Llama models | Recommended |
| `GROQ_MODEL` | Default model (`llama-3.3-70b-versatile`) | Optional |
| `ELEVENLABS_API_KEY` | Enables Scribe STT & multilingual TTS | For Voice AI |
| `ELEVENLABS_VOICE_ID` | ElevenLabs voice ID for TTS playback | Optional |
| `API_NINJAS_API_KEY` | Expanded global university search | Optional |
| `SERPAPI_API_KEY` | Google Maps coordinates & nearby places | Optional (falls back to labeled Nominatim geocoding for campus pins) |
| `DATABASE_URL` | SQLite database path (`sqlite:///./university_finder.db`) | Optional |
| `CORS_ORIGINS` | Allowed frontend origins | Optional |

Never commit `backend/.env` or expose API keys in frontend code.

---

## REST API Overview

- `GET /api/health` — Integration health check
- `GET /api/universities/global` — Initial global universities (Hipo + API Ninjas + Wikipedia images)
- `GET /api/universities/search` — Search by name, country, or academic domain
- `GET /api/universities/{university_id}` — Detailed university record with courses & scholarships
- `POST /api/universities/compare` — Side-by-side comparison + AI advisor summary
- `POST /api/universities/refine` — Refine shortlist via LangGraph workflow
- `POST /api/chat/start` / `POST /api/chat/message` / `GET /api/chat/{chat_id}` / `DELETE /api/chat/{chat_id}`
- `GET /api/chat/{chat_id}/profile` / `GET /api/chat/{chat_id}/recommendations`
- `POST /api/recommendations/generate` — Trigger full multi-agent pipeline
- `POST /api/audio/speech-to-text` — ElevenLabs Scribe STT
- `POST /api/audio/text-to-speech` — ElevenLabs TTS (MP3 audio stream)
- `GET /api/maps/university-location` / `GET /api/maps/nearby` / `GET /api/maps/directions`
- `GET /api/scholarships` — Discovered scholarships
- `GET /api/applications` / `POST /api/applications` / `PATCH /api/applications/{id}` / `DELETE /api/applications/{id}`
