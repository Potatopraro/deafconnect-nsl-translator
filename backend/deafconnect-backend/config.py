# config.py
"""
DeafConnect Backend — Centralised configuration.
All values are read from environment variables (or .env file).
"""

from __future__ import annotations

from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── AI provider ────────────────────────────────────────────────────────────
    ai_provider: str = "gemini"           # "gemini" | "openai"
    gemini_api_key: str = ""
    openai_api_key: str = ""

    # ── Model ──────────────────────────────────────────────────────────────────
    # Path to custom YOLOv8 weights trained on the Pioneer NSL Dataset
    # (5 000 images, 137 sign classes — see models/README.md for training guide)
    nsl_model_path: str = ""

    # ── Server ─────────────────────────────────────────────────────────────────
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = True

    # ── CORS ───────────────────────────────────────────────────────────────────
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # ── TTS ────────────────────────────────────────────────────────────────────
    tts_language: str = "en"   # gTTS language code

    # ── Cleanup ────────────────────────────────────────────────────────────────
    audio_max_age_hours: int = 24

    # ── Derived paths (not from env) ───────────────────────────────────────────
    base_dir: Path = Path(__file__).parent
    static_dir: Path = base_dir / "static"
    audio_dir: Path = static_dir / "audio"
    logs_dir: Path = base_dir / "logs"

    @field_validator("audio_dir", "static_dir", "logs_dir", mode="before")
    @classmethod
    def ensure_dirs(cls, v: Path) -> Path:
        Path(v).mkdir(parents=True, exist_ok=True)
        return Path(v)

    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def simulation_mode(self) -> bool:
        """True when no custom NSL model weights are provided."""
        return not bool(self.nsl_model_path and Path(self.nsl_model_path).exists())


settings = Settings()

# Ensure directories exist at import time
settings.audio_dir.mkdir(parents=True, exist_ok=True)
settings.logs_dir.mkdir(parents=True, exist_ok=True)
