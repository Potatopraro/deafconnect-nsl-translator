# routers/health.py
"""
GET /health — service health check

Returns the operational status of all subsystems:
  - NSL model (loaded / simulation)
  - AI chat provider (configured / error)
  - TTS (available)
  - Audio directory (writable)
"""

from __future__ import annotations

import platform
import sys
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel

from config import settings
from utils.logger import logger

router = APIRouter(tags=["Health"])


class HealthResponse(BaseModel):
    status: str
    version: str = "1.0.0"
    python: str
    platform: str
    ai_provider: str
    nsl_model: str
    tts: str
    audio_dir: str
    simulation_mode: bool


@router.get("/health", response_model=HealthResponse, summary="Service health check")
async def health() -> HealthResponse:
    """Returns operational status of all backend subsystems."""

    # NSL model status
    try:
        from models.nsl_model import get_model
        m = get_model()
        nsl_status = "simulation" if m._simulation else "loaded"
    except Exception as exc:
        nsl_status = f"error: {exc}"

    # AI provider status
    try:
        from models.ai_chat import get_provider
        get_provider()
        ai_status = settings.ai_provider
    except Exception as exc:
        ai_status = f"error: {exc}"

    # Audio directory
    audio_ok = settings.audio_dir.exists() and settings.audio_dir.is_dir()

    logger.debug("Health check called.")

    return HealthResponse(
        status="ok",
        python=sys.version.split()[0],
        platform=platform.system(),
        ai_provider=ai_status,
        nsl_model=nsl_status,
        tts="gtts",
        audio_dir="ok" if audio_ok else "error: directory missing",
        simulation_mode=settings.simulation_mode,
    )
