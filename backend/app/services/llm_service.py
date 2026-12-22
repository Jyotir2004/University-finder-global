import json
import logging
import re
from typing import Any, Dict, Optional

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_groq import ChatGroq

from app.config import get_settings

logger = logging.getLogger(__name__)

FALLBACK_MODELS = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
]


def _extract_json(text: str) -> Optional[Dict[str, Any]]:
    if not text:
        return None
    cleaned = text.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence:
        cleaned = fence.group(1).strip()
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else {"items": parsed}
    except json.JSONDecodeError:
        pass

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            parsed = json.loads(cleaned[start : end + 1])
            return parsed if isinstance(parsed, dict) else {"items": parsed}
        except json.JSONDecodeError:
            return None
    return None


class LLMService:
    """Wrapper over Groq ChatGroq with safe JSON parsing and model fallback."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.groq_api_key and self.settings.groq_api_key.strip())

    def _get_llm(self, model_name: Optional[str] = None, temperature: float = 0.2) -> ChatGroq:
        return ChatGroq(
            api_key=self.settings.groq_api_key,
            model=model_name or self.settings.groq_model,
            temperature=temperature,
            timeout=25,
            max_retries=0,
        )

    async def acomplete_text(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.3,
    ) -> Optional[str]:
        if not self.is_configured:
            logger.warning("GROQ_API_KEY is not configured.")
            return None

        models = [self.settings.groq_model] + [
            m for m in FALLBACK_MODELS if m != self.settings.groq_model
        ]
        last_err: Optional[Exception] = None
        for model_name in models:
            try:
                llm = self._get_llm(model_name=model_name, temperature=temperature)
                resp = await llm.ainvoke(
                    [
                        SystemMessage(content=system_prompt),
                        HumanMessage(content=user_prompt),
                    ]
                )
                return resp.content if isinstance(resp.content, str) else str(resp.content)
            except Exception as exc:
                last_err = exc
                logger.warning("Groq call failed with model %s: %s", model_name, exc)
        if last_err:
            logger.error("All Groq models failed: %s", last_err)
        return None

    async def acomplete_json(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.1,
    ) -> Optional[Dict[str, Any]]:
        json_system = (
            system_prompt.strip()
            + "\n\nCRITICAL: Respond with ONLY a valid JSON object. Do not include markdown fences or commentary outside JSON."
        )
        raw = await self.acomplete_text(json_system, user_prompt, temperature=temperature)
        if not raw:
            return None
        parsed = _extract_json(raw)
        if parsed is None:
            logger.warning("Failed to parse JSON from Groq output: %.250s", raw)
        return parsed


llm_service = LLMService()
