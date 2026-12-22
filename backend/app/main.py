import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import init_db
from app.routes import (
    applications,
    audio,
    chat,
    maps,
    recommendations,
    scholarships,
    universities,
)
from app.services.elevenlabs_service import elevenlabs_service
from app.services.llm_service import llm_service
from app.services.maps_service import maps_service

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing University Finder Global SQLite database...")
    init_db()
    logger.info(
        "Service status — Groq: %s | ElevenLabs: %s | SerpApi: %s | API Ninjas: %s",
        llm_service.is_configured,
        elevenlabs_service.is_configured,
        maps_service.serpapi_configured,
        bool(settings.api_ninjas_api_key),
    )
    yield
    logger.info("Shutting down University Finder Global backend.")


app = FastAPI(
    title="University Finder Global API",
    description="Agentic multi-agent university discovery, voice AI counselor, and interactive campus mapping platform.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(universities.router)
app.include_router(chat.router)
app.include_router(audio.router)
app.include_router(maps.router)
app.include_router(recommendations.router)
app.include_router(scholarships.router)
app.include_router(applications.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "University Finder Global",
        "integrations": {
            "groq_llm": llm_service.is_configured,
            "elevenlabs_voice": elevenlabs_service.is_configured,
            "serpapi_google_maps": maps_service.serpapi_configured,
            "api_ninjas_universities": bool(settings.api_ninjas_api_key),
            "hipo_universities": True,
        },
        "model": settings.groq_model,
    }


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "University Finder Global API is running.",
        "docs": "/docs",
    }
