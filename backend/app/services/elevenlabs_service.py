import logging
from typing import Any, Dict, Optional

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

ELEVENLABS_BASE_URL = "https://api.elevenlabs.io/v1"


class ElevenLabsError(Exception):
    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class ElevenLabsService:
    """Dedicated ElevenLabs Scribe STT & multilingual TTS integration."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.elevenlabs_api_key and self.settings.elevenlabs_api_key.strip())

    def _headers(self) -> Dict[str, str]:
        return {"xi-api-key": self.settings.elevenlabs_api_key.strip()}

    async def speech_to_text(
        self,
        audio_bytes: bytes,
        filename: str = "recording.webm",
        content_type: str = "audio/webm",
    ) -> Dict[str, Any]:
        if not self.is_configured:
            raise ElevenLabsError("ELEVENLABS_API_KEY is not configured on the backend.", status_code=503)
        if not audio_bytes:
            raise ElevenLabsError("Empty audio file received.", status_code=400)

        url = f"{ELEVENLABS_BASE_URL}/speech-to-text"
        files = {"file": (filename or "recording.webm", audio_bytes, content_type or "audio/webm")}
        data = {
            "model_id": self.settings.elevenlabs_stt_model or "scribe_v1",
        }

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(45)) as client:
                resp = await client.post(url, headers=self._headers(), files=files, data=data)
                if resp.status_code >= 400:
                    detail = resp.text[:400]
                    logger.warning("ElevenLabs STT error %s: %s", resp.status_code, detail)
                    raise ElevenLabsError(
                        f"ElevenLabs Speech-to-Text failed ({resp.status_code}): {detail}",
                        status_code=502 if resp.status_code >= 500 else resp.status_code,
                    )
                payload = resp.json()
                text = (payload.get("text") or "").strip()
                if not text:
                    raise ElevenLabsError("No speech detected in the audio recording.", status_code=422)
                return {
                    "text": text,
                    "language_code": payload.get("language_code"),
                    "provider": "elevenlabs_scribe",
                }
        except ElevenLabsError:
            raise
        except httpx.TimeoutException as exc:
            raise ElevenLabsError("ElevenLabs Speech-to-Text timed out.", status_code=504) from exc
        except Exception as exc:
            logger.exception("Unexpected ElevenLabs STT error")
            raise ElevenLabsError(f"Speech-to-Text error: {exc}", status_code=502) from exc

    async def text_to_speech(
        self,
        text: str,
        voice_id: Optional[str] = None,
    ) -> bytes:
        if not self.is_configured:
            raise ElevenLabsError("ELEVENLABS_API_KEY is not configured on the backend.", status_code=503)
        clean_text = (text or "").strip()
        if not clean_text:
            raise ElevenLabsError("Text cannot be empty.", status_code=400)

        vid = (voice_id or self.settings.elevenlabs_voice_id or "JBFqnCBsd6RMkjVDRZzb").strip()
        url = f"{ELEVENLABS_BASE_URL}/text-to-speech/{vid}"
        headers = {
            **self._headers(),
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        }
        body = {
            "text": clean_text[:3000],
            "model_id": self.settings.elevenlabs_tts_model or "eleven_multilingual_v2",
            "voice_settings": {
                "stability": 0.45,
                "similarity_boost": 0.75,
            },
        }

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(45)) as client:
                resp = await client.post(url, headers=headers, json=body)
                if resp.status_code >= 400:
                    detail = resp.text[:400]
                    logger.warning("ElevenLabs TTS error %s: %s", resp.status_code, detail)
                    raise ElevenLabsError(
                        f"ElevenLabs Text-to-Speech failed ({resp.status_code}): {detail}",
                        status_code=502 if resp.status_code >= 500 else resp.status_code,
                    )
                return resp.content
        except ElevenLabsError:
            raise
        except httpx.TimeoutException as exc:
            raise ElevenLabsError("ElevenLabs Text-to-Speech timed out.", status_code=504) from exc
        except Exception as exc:
            logger.exception("Unexpected ElevenLabs TTS error")
            raise ElevenLabsError(f"Text-to-Speech error: {exc}", status_code=502) from exc


elevenlabs_service = ElevenLabsService()
