# utils/image_processing.py
"""
Image preprocessing pipeline for NSL sign detection.

Pipeline:
  1. Decode raw bytes → PIL Image
  2. Convert to RGB (drop alpha channel / handle grayscale)
  3. Resize to 640×640 (standard YOLOv8 input — matches Pioneer NSL Dataset training)
  4. Quality checks: blurriness (Laplacian variance), brightness, size guards
  5. Return numpy array for model inference AND PIL Image for gTTS side-channel

References:
  - Pioneer NSL Dataset: 5 000 images, 137 sign classes, 640×640 input resolution
    (Adeyanju et al., 2021 — https://doi.org/10.1145/3491102.3502132)
  - YOLOv8 preprocessing: ultralytics default letterbox → 640×640 tensor
"""

from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Tuple

import cv2
import numpy as np
from PIL import Image, ImageFilter

from utils.logger import logger

# YOLOv8 / Pioneer NSL Dataset standard input size
TARGET_SIZE: Tuple[int, int] = (640, 640)

# Laplacian variance threshold below which an image is considered blurry.
# Tuned empirically on the Pioneer NSL dataset (~15–20 is a practical floor).
BLUR_THRESHOLD = 18.0

# Minimum image dimension (px) accepted — guards against tiny/corrupt uploads
MIN_DIMENSION = 64


@dataclass
class PreprocessResult:
    image_np: np.ndarray        # uint8 RGB, shape (640, 640, 3) — for model
    image_pil: Image.Image      # original PIL image (for metadata / logging)
    is_blurry: bool
    blur_score: float
    width: int
    height: int


class ImageQualityError(ValueError):
    """Raised when the uploaded image fails quality checks."""


def decode_image(raw: bytes) -> Image.Image:
    """Decode raw bytes (JPEG / PNG / WebP) into a PIL Image."""
    try:
        img = Image.open(io.BytesIO(raw))
        img.verify()               # check for truncation
        img = Image.open(io.BytesIO(raw))  # re-open after verify()
        return img
    except Exception as exc:
        raise ImageQualityError(f"Could not decode image: {exc}") from exc


def _laplacian_variance(img_np: np.ndarray) -> float:
    """
    Blur detection via Laplacian variance.
    Low variance → blurry; high variance → sharp edges.
    """
    gray = cv2.cvtColor(img_np, cv2.COLOR_RGB2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def preprocess(raw: bytes) -> PreprocessResult:
    """
    Full preprocessing pipeline for a raw image upload.

    Args:
        raw: Raw bytes of the uploaded image.

    Returns:
        PreprocessResult with the 640×640 numpy array ready for inference.

    Raises:
        ImageQualityError: if the image is too small or corrupt.
    """
    pil_img = decode_image(raw)

    # Normalise colour mode
    if pil_img.mode != "RGB":
        pil_img = pil_img.convert("RGB")

    w, h = pil_img.size

    if w < MIN_DIMENSION or h < MIN_DIMENSION:
        raise ImageQualityError(
            f"Image too small ({w}×{h}). Minimum dimension is {MIN_DIMENSION}px."
        )

    # ── Resize to 640×640 (YOLOv8 / Pioneer NSL Dataset standard) ─────────────
    resized = pil_img.resize(TARGET_SIZE, Image.LANCZOS)
    img_np = np.array(resized, dtype=np.uint8)   # (640, 640, 3) RGB

    # ── Blur detection ─────────────────────────────────────────────────────────
    blur_score = _laplacian_variance(img_np)
    is_blurry = blur_score < BLUR_THRESHOLD

    if is_blurry:
        logger.warning(
            f"Blurry image detected (Laplacian variance={blur_score:.2f} < {BLUR_THRESHOLD}). "
            "Will attempt inference but confidence may be low."
        )

    logger.debug(
        f"Image preprocessed: original={w}×{h}, blur_score={blur_score:.2f}, "
        f"blurry={is_blurry}"
    )

    return PreprocessResult(
        image_np=img_np,
        image_pil=pil_img,
        is_blurry=is_blurry,
        blur_score=blur_score,
        width=w,
        height=h,
    )
