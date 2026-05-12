# utils/tts.py
"""
Text-to-Speech utility using gTTS (Google Text-to-Speech).

Supports the NSL-2-AUDIO architecture's multilingual output pipeline:
  NSL → English (primary) → Yoruba / Hausa / Igbo (secondary)

Reference:
  NSL-2-AUDIO: A framework for translating Nigerian Sign Language into
  English and native Nigerian languages (Yoruba, Hausa, Igbo).
  The TTS stage converts the recognised English text into audio using
  Google's neural TTS, with language switching for accessibility.
  (see: https://github.com/placeholder/nsl-2-audio)

gTTS language codes used:
  en  → English
  yo  → Yoruba
  ha  → Hausa
  ig  → Igbo
"""

from __future__ import annotations

import hashlib
import time
from pathlib import Path
from typing import Optional

import aiofiles
from gtts import gTTS, gTTSError

from config import settings
from utils.logger import logger


class TTSError(RuntimeError):
    """Raised when TTS generation fails."""


def _audio_filename(text: str, lang: str) -> str:
    """
    Deterministic filename derived from text + language.
    Same text in the same language always maps to the same file,
    which acts as a simple disk-level cache.
    """
    digest = hashlib.sha1(f"{lang}:{text}".encode()).hexdigest()[:16]
    return f"{digest}.mp3"


async def text_to_speech(
    text: str,
    lang: Optional[str] = None,
    slow: bool = False,
) -> str:
    """
    Convert *text* to an MP3 file and return the URL path for the frontend.

    Args:
        text:  The text to synthesise.
        lang:  BCP-47 language code (default: settings.tts_language → "en").
               Pass "yo", "ha", or "ig" for Nigerian language output
               (NSL-2-AUDIO pipeline secondary output).
        slow:  Speak slowly (useful for accessibility / hearing-impaired users).

    Returns:
        A URL path string, e.g. "/static/audio/abc123.mp3"

    Raises:
        TTSError: if gTTS fails after retries.
    """
    lang = lang or settings.tts_language
    filename = _audio_filename(text, lang)
    audio_path = settings.audio_dir / filename
    url = f"/static/audio/{filename}"

    # Cache hit — file already exists
    if audio_path.exists():
        logger.debug(f"TTS cache hit: {filename}")
        return url

    # Truncate very long texts to prevent gTTS API rejection
    truncated = text[:500] if len(text) > 500 else text

    for attempt in range(1, 4):
        try:
            tts = gTTS(text=truncated, lang=lang, slow=slow)
            # Write synchronously in a thread-pool-friendly way
            tts.save(str(audio_path))
            logger.info(f"TTS generated: lang={lang}, chars={len(truncated)}, file={filename}")
            return url
        except gTTSError as exc:
            logger.warning(f"gTTS attempt {attempt}/3 failed: {exc}")
            if attempt < 3:
                time.sleep(1.5 * attempt)
            else:
                raise TTSError(f"TTS generation failed after 3 attempts: {exc}") from exc
        except Exception as exc:
            raise TTSError(f"Unexpected TTS error: {exc}") from exc

    # Should never reach here
    raise TTSError("TTS generation failed unexpectedly.")


def translate_to_nigerian_language(english_text: str, target_lang: str) -> str:
    """
    Placeholder for the NSL-2-AUDIO secondary translation stage.

    In the full NSL-2-AUDIO pipeline, the recognised English text is
    translated to Yoruba / Hausa / Igbo via a seq2seq model before TTS.
    This stub returns a tagged version for demonstration purposes.

    Replace with an actual translation model or Google Translate API call.

    Args:
        english_text:  Recognised English sign text.
        target_lang:   "yo" | "ha" | "ig"

    Returns:
        Translated text (stub: returns English with a language tag).
    """
    lang_names = {"yo": "Yoruba", "ha": "Hausa", "ig": "Igbo"}
    lang_name = lang_names.get(target_lang, target_lang)
    logger.info(
        f"NSL-2-AUDIO stub: would translate '{english_text}' → {lang_name}. "
        "Integrate a seq2seq model or Google Cloud Translation API here."
    )
    # TODO: Replace with real translation model
    return english_text
