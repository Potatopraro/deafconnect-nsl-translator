# utils/cleanup.py
"""
Scheduled cleanup of generated audio files.

Runs daily via APScheduler (AsyncIOScheduler) and deletes any .mp3 files
in the static/audio directory that are older than AUDIO_MAX_AGE_HOURS.
This prevents unbounded disk usage in production.
"""

from __future__ import annotations

import time
from pathlib import Path

from config import settings
from utils.logger import logger


def cleanup_old_audio() -> int:
    """
    Delete audio files older than settings.audio_max_age_hours.

    Returns:
        Number of files deleted.
    """
    audio_dir: Path = settings.audio_dir
    max_age_seconds = settings.audio_max_age_hours * 3600
    now = time.time()
    deleted = 0

    if not audio_dir.exists():
        return 0

    for audio_file in audio_dir.glob("*.mp3"):
        try:
            age = now - audio_file.stat().st_mtime
            if age > max_age_seconds:
                audio_file.unlink()
                deleted += 1
                logger.debug(f"Deleted old audio file: {audio_file.name} (age={age/3600:.1f}h)")
        except Exception as exc:
            logger.error(f"Failed to delete {audio_file.name}: {exc}")

    if deleted:
        logger.info(f"Audio cleanup complete: {deleted} file(s) removed.")
    else:
        logger.debug("Audio cleanup: no files old enough to delete.")

    return deleted
