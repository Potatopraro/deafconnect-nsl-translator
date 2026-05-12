# models/ai_chat.py
"""
Generative AI chatbot integration for DeafConnect.

Supports:
  - Google Gemini 1.5 Flash (default, free tier available)
  - OpenAI GPT-4o-mini (fallback)

System prompt is designed for the Deaf community:
  - Patient, concise, jargon-free responses
  - Awareness of NSL / ASL terminology
  - Encouraging tone for users who may rely on TTS output

Switch between providers via AI_PROVIDER env var ("gemini" | "openai").
"""

from __future__ import annotations

import time
from abc import ABC, abstractmethod
from typing import AsyncGenerator

from config import settings
from utils.logger import logger

# ── System prompt (shared across both providers) ───────────────────────────────
SYSTEM_PROMPT = """
You are DeafConnect Assistant — a friendly, patient AI helper built specifically
for Deaf and hard-of-hearing users in Nigeria.

Your role:
- Answer questions clearly and concisely (responses under 120 words when possible).
- Use simple, everyday language — your text will be read aloud via Text-to-Speech.
- Avoid bullet points and markdown — write in natural spoken sentences.
- Show awareness of Nigerian Sign Language (NSL) and the challenges faced by the
  Nigerian Deaf community (access to education, healthcare, public services).
- When users describe health symptoms or emergencies, encourage them to seek
  professional help and mention relevant Nigerian resources (e.g. LUTH, NAFDAC).
- Be warm, encouraging, and never condescending.
- Do not discuss topics unrelated to the user's wellbeing, communication, or the
  DeafConnect service.
""".strip()


class BaseChatProvider(ABC):
    """Abstract base for AI chat providers."""

    @abstractmethod
    async def chat(self, message: str, history: list | None = None) -> str:
        """Send *message* and return the assistant's text reply."""

    @abstractmethod
    async def stream(
        self, message: str, history: list | None = None
    ) -> AsyncGenerator[str, None]:
        """Yield reply tokens for streaming / WebSocket use."""


# ── Google Gemini ──────────────────────────────────────────────────────────────

class GeminiProvider(BaseChatProvider):
    """Uses google-generativeai SDK with gemini-1.5-flash."""

    def __init__(self) -> None:
        import google.generativeai as genai  # type: ignore
        if not settings.gemini_api_key:
            raise ValueError(
                "GEMINI_API_KEY is not set. Add it to your .env file. "
                "Get a key at https://aistudio.google.com/app/apikey"
            )
        genai.configure(api_key=settings.gemini_api_key)
        self._model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=SYSTEM_PROMPT,
            generation_config={
                "temperature": 0.7,
                "max_output_tokens": 300,
                "top_p": 0.9,
            },
        )
        logger.info("Gemini 1.5 Flash provider initialised.")

    async def chat(self, message: str, history: list | None = None) -> str:
        import asyncio
        import google.generativeai as genai  # type: ignore

        # Build conversation history for multi-turn if provided
        chat_session = self._model.start_chat(history=history or [])

        for attempt in range(1, 4):
            try:
                # Gemini SDK is synchronous — run in executor to avoid blocking
                loop = asyncio.get_event_loop()
                response = await loop.run_in_executor(
                    None, lambda: chat_session.send_message(message)
                )
                reply = response.text.strip()
                logger.info(f"Gemini reply generated: {len(reply)} chars")
                return reply
            except Exception as exc:
                logger.warning(f"Gemini attempt {attempt}/3 failed: {exc}")
                if attempt < 3:
                    await asyncio.sleep(1.5 * attempt)
                else:
                    raise RuntimeError(f"Gemini chat failed: {exc}") from exc

        raise RuntimeError("Gemini chat failed after retries.")

    async def stream(
        self, message: str, history: list | None = None
    ) -> AsyncGenerator[str, None]:
        import asyncio
        import google.generativeai as genai  # type: ignore

        chat_session = self._model.start_chat(history=history or [])

        loop = asyncio.get_event_loop()
        response = await loop.run_in_executor(
            None,
            lambda: chat_session.send_message(message, stream=True),
        )
        for chunk in response:
            if chunk.text:
                yield chunk.text


# ── OpenAI GPT-4o-mini ─────────────────────────────────────────────────────────

class OpenAIProvider(BaseChatProvider):
    """Uses openai SDK with gpt-4o-mini."""

    def __init__(self) -> None:
        from openai import AsyncOpenAI  # type: ignore
        if not settings.openai_api_key:
            raise ValueError("OPENAI_API_KEY is not set.")
        self._client = AsyncOpenAI(api_key=settings.openai_api_key)
        logger.info("OpenAI GPT-4o-mini provider initialised.")

    async def chat(self, message: str, history: list | None = None) -> str:
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        if history:
            messages.extend(history)
        messages.append({"role": "user", "content": message})

        response = await self._client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,  # type: ignore[arg-type]
            max_tokens=300,
            temperature=0.7,
        )
        reply = response.choices[0].message.content or ""
        logger.info(f"OpenAI reply generated: {len(reply)} chars")
        return reply.strip()

    async def stream(
        self, message: str, history: list | None = None
    ) -> AsyncGenerator[str, None]:
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        if history:
            messages.extend(history)
        messages.append({"role": "user", "content": message})

        stream = await self._client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,  # type: ignore[arg-type]
            max_tokens=300,
            stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta.content
            if delta:
                yield delta


# ── Provider factory ───────────────────────────────────────────────────────────

def get_chat_provider() -> BaseChatProvider:
    """Instantiate the configured AI chat provider."""
    provider = settings.ai_provider.lower()
    if provider == "gemini":
        return GeminiProvider()
    elif provider == "openai":
        return OpenAIProvider()
    else:
        raise ValueError(
            f"Unknown AI_PROVIDER='{provider}'. "
            "Set AI_PROVIDER to 'gemini' or 'openai' in your .env file."
        )


# ── Module-level singleton ─────────────────────────────────────────────────────

_provider_instance: BaseChatProvider | None = None


def get_provider() -> BaseChatProvider:
    global _provider_instance
    if _provider_instance is None:
        _provider_instance = get_chat_provider()
    return _provider_instance


def load_provider() -> None:
    """Called from FastAPI lifespan to initialise the AI provider at startup."""
    try:
        get_provider()
        logger.info(f"AI chat provider '{settings.ai_provider}' ready.")
    except Exception as exc:
        logger.error(
            f"Failed to initialise AI provider: {exc}. "
            "Chat endpoint will return errors until corrected."
        )
