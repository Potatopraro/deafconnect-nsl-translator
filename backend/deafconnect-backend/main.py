# main.py
"""
DeafConnect Backend — FastAPI Application Entry Point

Architecture: NSL-2-AUDIO pipeline
  ┌─────────────────────────────────────────────────────────────────────┐
  │  Client (React/DeafConnect frontend)                                │
  │       │ POST /api/translate   (multipart image)                     │
  │       │ POST /api/chat        (JSON message)                        │
  │       │ WS   /ws/chat         (streaming tokens)                    │
  │       │ GET  /static/audio/*  (MP3 files)                           │
  └───────┼─────────────────────────────────────────────────────────────┘
          │
  ┌───────▼─────────────────────────────────────────────────────────────┐
  │  FastAPI Application                                                │
  │  ┌──────────────────┐  ┌─────────────────┐  ┌────────────────────┐ │
  │  │  /api/translate  │  │   /api/chat     │  │    /ws/chat        │ │
  │  │  ─────────────── │  │   ───────────── │  │    ────────────    │ │
  │  │  Image upload    │  │  Gemini/OpenAI  │  │  Streaming WS      │ │
  │  │  → Preprocess    │  │  System prompt  │  │  token-by-token    │ │
  │  │  → YOLOv8 infer  │  │  → gTTS MP3    │  │  → gTTS MP3        │ │
  │  │  → NSL dict      │  │  → JSON reply  │  │  → done payload    │ │
  │  │  → gTTS MP3      │  └─────────────────┘  └────────────────────┘ │
  │  └──────────────────┘                                               │
  │  ┌──────────────────────────────────────────────────────────────┐   │
  │  │  APScheduler — daily audio cleanup (max age: 24 h)           │   │
  │  └──────────────────────────────────────────────────────────────┘   │
  └─────────────────────────────────────────────────────────────────────┘

References:
  - Pioneer NSL Dataset (5 000 images, 137 classes): Adeyanju et al., 2021
  - NSL-2-AUDIO multilingual pipeline (EN → Yoruba / Hausa / Igbo)
  - YOLOv8: https://docs.ultralytics.com
  - Google Gemini: https://ai.google.dev
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from config import settings
from models.ai_chat import load_provider
from models.nsl_model import load_model
from routers import chat, health, translate
from utils.cleanup import cleanup_old_audio
from utils.logger import logger


# ── Lifespan (startup + shutdown) ─────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """
    Manages application lifecycle:
      Startup  → load ML model, initialise AI provider, start scheduler
      Shutdown → stop scheduler gracefully
    """
    logger.info("=" * 60)
    logger.info("  DeafConnect Backend starting up…")
    logger.info(f"  AI Provider : {settings.ai_provider}")
    logger.info(f"  NSL Model   : {'custom weights' if not settings.simulation_mode else 'SIMULATION MODE'}")
    logger.info(f"  TTS Lang    : {settings.tts_language}")
    logger.info(f"  Audio dir   : {settings.audio_dir}")
    logger.info("=" * 60)

    # ── Load NSL detection model ───────────────────────────────────────────────
    try:
        load_model()
    except Exception as exc:
        logger.error(f"Failed to load NSL model: {exc}")

    # ── Load AI chat provider ──────────────────────────────────────────────────
    try:
        load_provider()
    except Exception as exc:
        logger.error(f"Failed to load AI provider: {exc}")

    # ── Start background scheduler ─────────────────────────────────────────────
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        cleanup_old_audio,
        trigger="interval",
        hours=24,
        id="audio_cleanup",
        name="Delete old audio files",
        misfire_grace_time=3600,
    )
    scheduler.start()
    logger.info("Background scheduler started (audio cleanup every 24 h).")

    # Run cleanup immediately on startup to clear any leftover files
    cleanup_old_audio()

    yield  # ← application runs here

    # ── Shutdown ───────────────────────────────────────────────────────────────
    scheduler.shutdown(wait=False)
    logger.info("DeafConnect Backend shut down cleanly.")


# ── Application factory ────────────────────────────────────────────────────────

def create_app() -> FastAPI:
    app = FastAPI(
        title="DeafConnect API",
        description=(
            "Nigerian Sign Language (NSL) translation and AI chatbot backend.\n\n"
            "**NSL-2-AUDIO Pipeline**: Image → YOLOv8 (Pioneer NSL Dataset, 137 classes) "
            "→ English gloss → gTTS MP3 → optional Yoruba/Hausa/Igbo TTS.\n\n"
            "Set `VITE_USE_MOCK=false` in the frontend `.env` to connect to this server."
        ),
        version="1.0.0",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # ── CORS ───────────────────────────────────────────────────────────────────
    origins = settings.cors_origins_list()
    logger.info(f"CORS allowed origins: {origins}")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    # ── Static files (generated audio MP3s) ───────────────────────────────────
    settings.static_dir.mkdir(parents=True, exist_ok=True)
    settings.audio_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/static", StaticFiles(directory=str(settings.static_dir)), name="static")

    # ── Routers ────────────────────────────────────────────────────────────────
    app.include_router(translate.router)
    app.include_router(chat.router)
    app.include_router(health.router)

    # ── Global exception handler ───────────────────────────────────────────────
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.error(f"Unhandled exception on {request.method} {request.url}: {exc}")
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected server error occurred. Check server logs."},
        )

    # ── Root redirect ──────────────────────────────────────────────────────────
    @app.get("/", include_in_schema=False)
    async def root() -> dict:
        return {
            "service": "DeafConnect API",
            "version": "1.0.0",
            "docs": "/docs",
            "health": "/health",
        }

    return app


app = create_app()


# ── Dev entry point ────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level="debug" if settings.debug else "info",
    )
