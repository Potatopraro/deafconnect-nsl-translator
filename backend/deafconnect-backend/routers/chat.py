# routers/chat.py
"""
AI Chatbot endpoints:

  POST /api/chat          — standard HTTP request/response
  GET  /ws/chat           — WebSocket for real-time streaming

Both endpoints:
  1. Receive a user message.
  2. Forward it to the configured AI provider (Gemini / OpenAI).
  3. Generate a TTS audio file of the reply.
  4. Return the reply text + audio URL.

WebSocket protocol (JSON messages):
  Client → Server:  { "message": "How are you?" }
  Server → Client:  { "type": "token", "data": "I am" }   (streaming tokens)
                    { "type": "done", "reply": "...", "audio_url": "..." }
                    { "type": "error", "detail": "..." }
"""

from __future__ import annotations

import json
import time
from typing import Annotated

from fastapi import APIRouter, Body, HTTPException, WebSocket, WebSocketDisconnect, status
from pydantic import BaseModel, Field

from models.ai_chat import get_provider
from utils.logger import logger
from utils.tts import TTSError, text_to_speech

router = APIRouter(tags=["Chatbot"])


# ── Schemas ───────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    language: str = Field(default="en", description="TTS language code: en / yo / ha / ig")


class ChatResponse(BaseModel):
    reply: str
    audio_url: str | None = None


# ── HTTP endpoint ─────────────────────────────────────────────────────────────

@router.post(
    "/api/chat",
    response_model=ChatResponse,
    summary="Send a message to the AI assistant and receive a text + audio reply",
)
async def chat(
    body: Annotated[ChatRequest, Body()],
) -> ChatResponse:
    """
    **AI Chatbot Endpoint**

    Accepts a JSON body `{ "message": "...", "language": "en" }`,
    queries the configured Generative AI provider (Gemini / GPT-4o-mini),
    synthesises a TTS audio file, and returns reply + audio URL.

    The assistant is primed with a system prompt tailored for deaf users
    in Nigeria — concise, plain-language, TTS-friendly responses.
    """
    t0 = time.perf_counter()
    logger.info(f"Chat request: len={len(body.message)}, lang={body.language}")

    # ── AI inference ──────────────────────────────────────────────────────────
    try:
        provider = get_provider()
        reply = await provider.chat(body.message)
    except Exception as exc:
        logger.error(f"AI provider error: {exc}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "The AI assistant is temporarily unavailable. "
                "Check your API key and provider settings."
            ),
        )

    if not reply:
        reply = "I'm sorry, I could not generate a response. Please try again."

    # ── TTS ───────────────────────────────────────────────────────────────────
    audio_url: str | None = None
    try:
        audio_url = await text_to_speech(reply, lang=body.language)
    except TTSError as exc:
        logger.error(f"TTS error for chat reply: {exc}")

    elapsed = (time.perf_counter() - t0) * 1000
    logger.info(f"Chat complete: reply_len={len(reply)}, audio={'yes' if audio_url else 'no'}, elapsed={elapsed:.0f}ms")

    return ChatResponse(reply=reply, audio_url=audio_url)


# ── WebSocket endpoint ────────────────────────────────────────────────────────

@router.websocket("/ws/chat")
async def ws_chat(websocket: WebSocket) -> None:
    """
    **WebSocket Chat Endpoint**

    Real-time streaming chat using token-by-token AI output.

    Client sends:
        { "message": "Your question", "language": "en" }

    Server sends (in order):
        { "type": "token", "data": "<partial text>" }   ← repeated N times
        { "type": "done", "reply": "<full text>", "audio_url": "..." }

    On error:
        { "type": "error", "detail": "<reason>" }
    """
    await websocket.accept()
    client = websocket.client
    logger.info(f"WebSocket connected: {client}")

    try:
        while True:
            # ── Receive message ───────────────────────────────────────────────
            raw = await websocket.receive_text()
            try:
                data = json.loads(raw)
                message: str = data.get("message", "").strip()
                language: str = data.get("language", "en")
            except (json.JSONDecodeError, AttributeError):
                await websocket.send_json({"type": "error", "detail": "Invalid JSON payload."})
                continue

            if not message:
                await websocket.send_json({"type": "error", "detail": "Message cannot be empty."})
                continue

            logger.info(f"WS chat message: len={len(message)}, lang={language}")

            # ── Stream AI tokens ──────────────────────────────────────────────
            full_reply = ""
            try:
                provider = get_provider()
                async for token in provider.stream(message):
                    full_reply += token
                    await websocket.send_json({"type": "token", "data": token})
            except Exception as exc:
                logger.error(f"WS AI stream error: {exc}")
                await websocket.send_json({
                    "type": "error",
                    "detail": "AI provider error. Check server logs.",
                })
                continue

            # ── Generate TTS ──────────────────────────────────────────────────
            audio_url: str | None = None
            try:
                audio_url = await text_to_speech(full_reply, lang=language)
            except TTSError as exc:
                logger.error(f"WS TTS error: {exc}")

            # ── Send completion ───────────────────────────────────────────────
            await websocket.send_json({
                "type": "done",
                "reply": full_reply,
                "audio_url": audio_url,
            })
            logger.info(f"WS reply sent: len={len(full_reply)}, audio={'yes' if audio_url else 'no'}")

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected: {client}")
    except Exception as exc:
        logger.error(f"Unexpected WebSocket error: {exc}")
        try:
            await websocket.send_json({"type": "error", "detail": "Internal server error."})
        except Exception:
            pass
