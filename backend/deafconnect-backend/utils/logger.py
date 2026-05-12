# utils/logger.py
"""
Structured logging via loguru.
All translation and chat events are written to logs/deafconnect.log
and echoed to stdout in a coloured format during development.
"""

import sys
from pathlib import Path

from loguru import logger

from config import settings

_LOG_FILE = settings.logs_dir / "deafconnect.log"

# Remove default handler
logger.remove()

# ── Stdout handler (dev-friendly, coloured) ───────────────────────────────────
logger.add(
    sys.stdout,
    format=(
        "<green>{time:YYYY-MM-DD HH:mm:ss}</green> | "
        "<level>{level: <8}</level> | "
        "<cyan>{name}</cyan>:<cyan>{line}</cyan> — <level>{message}</level>"
    ),
    level="DEBUG" if settings.debug else "INFO",
    colorize=True,
)

# ── Rotating file handler ─────────────────────────────────────────────────────
logger.add(
    str(_LOG_FILE),
    format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{line} — {message}",
    level="DEBUG",
    rotation="10 MB",
    retention="14 days",
    compression="gz",
    enqueue=True,   # thread-safe
)

__all__ = ["logger"]
