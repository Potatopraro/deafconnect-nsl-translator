# routers/translate.py
"""
POST /api/translate

Accepts a multipart/form-data image upload, runs NSL sign detection,
generates a TTS audio file, and returns the recognised text + audio URL.

Pipeline (NSL-2-AUDIO stage 1):
  Image upload → preprocessing (640×640) → YOLOv8 inference → gloss lookup
  → gTTS MP3 → JSON response

References:
  - Pioneer NSL Dataset (137 classes): Adeyanju et al., 2021
  - YOLOv8 inference: ultralytics docs — https://docs.ultralytics.com
"""

from __future__ import annotations

import time
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from models.nsl_model import get_model
from utils.image_processing import ImageQualityError, preprocess
from utils.logger import logger
from utils.tts import TTSError, text_to_speech

router = APIRouter(prefix="/api", tags=["Translation"])

# Allowed MIME types
_ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
# Max upload size: 10 MB
_MAX_SIZE_BYTES = 10 * 1024 * 1024


class TranslateResponse(BaseModel):
    success: bool
    text: str
    audio_url: str | None = None
    confidence: float | None = None
    blur_warning: bool = False
    simulation_mode: bool = False


@router.post(
    "/translate",
    response_model=TranslateResponse,
    summary="Translate an NSL sign image to English text + audio",
)
async def translate_sign(
    image: Annotated[UploadFile, File(description="JPEG/PNG image of the hand sign")],
) -> TranslateResponse:
    """
    **NSL Translation Endpoint**

    1. Validates and preprocesses the uploaded image (640×640 resize, blur check).
    2. Runs YOLOv8 inference on the Pioneer NSL Dataset model (or simulation).
    3. Maps the detected class to an English gloss via `NSL_DICTIONARY`.
    4. Synthesises audio using gTTS (NSL-2-AUDIO TTS stage).
    5. Returns the recognised text and audio URL.
    """
    t0 = time.perf_counter()
    logger.info(f"Translation request: filename={image.filename}, content_type={image.content_type}")

    # ── Validate upload ────────────────────────────────────────────────────────
    if image.content_type not in _ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported file type: {image.content_type}. Use JPEG or PNG.",
        )

    raw = await image.read()

    if len(raw) > _MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large ({len(raw)//1024} KB). Maximum is 10 MB.",
        )

    if len(raw) < 512:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is too small to be a valid image.",
        )

    # ── Preprocess ────────────────────────────────────────────────────────────
    try:
        prep = preprocess(raw)
    except ImageQualityError as exc:
        logger.warning(f"Image quality error: {exc}")
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))

    # ── Inference ─────────────────────────────────────────────────────────────
    model = get_model()
    detection = model.predict(prep.image_np)

    if detection is None:
        logger.info("No sign detected in the uploaded image.")
        return TranslateResponse(
            success=False,
            text="Could not detect a sign — please try again with better lighting.",
            blur_warning=prep.is_blurry,
        )

    if prep.is_blurry:
        logger.warning(f"Blurry image returned result: '{detection.gloss}' — confidence may be low")

    gloss = detection.gloss

    # ── TTS ───────────────────────────────────────────────────────────────────
    audio_url: str | None = None
    try:
        audio_url = await text_to_speech(gloss)
    except TTSError as exc:
        logger.error(f"TTS failed for '{gloss}': {exc}")
        # Non-fatal — return text without audio

    elapsed = (time.perf_counter() - t0) * 1000
    logger.info(
        f"Translation complete: gloss='{gloss}', conf={detection.confidence:.3f}, "
        f"blurry={prep.is_blurry}, audio={'yes' if audio_url else 'no'}, "
        f"elapsed={elapsed:.0f}ms"
    )

    return TranslateResponse(
        success=True,
        text=gloss,
        audio_url=audio_url,
        confidence=round(detection.confidence, 3),
        blur_warning=prep.is_blurry,
        simulation_mode=model._simulation,
    )
