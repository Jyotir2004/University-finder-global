from fastapi import APIRouter, File, HTTPException, Response, UploadFile

from app.schemas.schemas import SpeechToTextResponse, TextToSpeechRequest
from app.services.elevenlabs_service import ElevenLabsError, elevenlabs_service

router = APIRouter(prefix="/api/audio", tags=["Voice AI"])

MAX_AUDIO_BYTES = 15 * 1024 * 1024


@router.post("/speech-to-text", response_model=SpeechToTextResponse)
async def speech_to_text(file: UploadFile = File(...)):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Audio file is empty.")
    if len(content) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio recording exceeds 15 MB limit.")

    try:
        result = await elevenlabs_service.speech_to_text(
            audio_bytes=content,
            filename=file.filename or "recording.webm",
            content_type=file.content_type or "audio/webm",
        )
        return SpeechToTextResponse(**result)
    except ElevenLabsError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/text-to-speech")
async def text_to_speech(payload: TextToSpeechRequest):
    try:
        audio_bytes = await elevenlabs_service.text_to_speech(
            text=payload.text,
            voice_id=payload.voice_id,
        )
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={"Cache-Control": "no-store"},
        )
    except ElevenLabsError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
