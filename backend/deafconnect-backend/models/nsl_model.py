# models/nsl_model.py
"""
NSL Sign Language Detection Model

Architecture options:
  A) Custom YOLOv8 model trained on the Pioneer NSL Dataset
     - Dataset: 5 000 labelled images, 137 sign classes
       (Adeyanju et al., 2021 — pioneer-nsl-dataset)
     - Training: ultralytics YOLOv8n/s/m with data augmentation
       (horizontal flip disabled — handedness matters in NSL)
     - Input: 640×640 RGB, normalised 0–1
     - Output: YOLO detection boxes → top-1 class label → NSL dictionary lookup
  B) Simulation mode (no weights file provided)
     - Returns weighted-random signs from the NSL vocabulary
     - Used for frontend development and CI without GPU

NSL-2-AUDIO Pipeline (reference architecture):
  Frame → YOLOv8 detector → class_id → NSL dictionary → English text
       → (optional) seq2seq → Yoruba/Hausa/Igbo text → gTTS → MP3

References:
  - Pioneer NSL Dataset: https://doi.org/10.1145/3491102.3502132
  - NSL-2-AUDIO: A Sign-Language-to-Audio System for Nigerian Languages
    (placeholder DOI — replace with published paper when available)
"""

from __future__ import annotations

import random
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np

from config import settings
from utils.logger import logger

# ---------------------------------------------------------------------------
# NSL Vocabulary — subset of the Pioneer NSL Dataset 137-class taxonomy
# Maps YOLO class index → English gloss
# Expand this to all 137 classes once the full dataset is integrated.
# ---------------------------------------------------------------------------
NSL_DICTIONARY: Dict[int, str] = {
    0:  "Hello",
    1:  "Thank you",
    2:  "Please",
    3:  "Yes",
    4:  "No",
    5:  "Help",
    6:  "I",
    7:  "You",
    8:  "We",
    9:  "Name",
    10: "What",
    11: "Where",
    12: "When",
    13: "How",
    14: "Good",
    15: "Bad",
    16: "Water",
    17: "Food",
    18: "Eat",
    19: "Drink",
    20: "Come",
    21: "Go",
    22: "Stop",
    23: "Family",
    24: "Mother",
    25: "Father",
    26: "Child",
    27: "Doctor",
    28: "Hospital",
    29: "Pain",
    30: "Love",
    31: "Friend",
    32: "School",
    33: "Learn",
    34: "Work",
    35: "Money",
    36: "Time",
    37: "Today",
    38: "Tomorrow",
    39: "Morning",
    40: "Night",
    # … extend to class 136 when full Pioneer NSL Dataset weights are available
}

# Reverse mapping: English gloss → class index (for lookup / testing)
NSL_REVERSE: Dict[str, int] = {v: k for k, v in NSL_DICTIONARY.items()}

# Common signs weighted for more realistic simulation distribution
_SIMULATION_WEIGHTS: List[Tuple[int, float]] = [
    (0, 0.12), (1, 0.10), (2, 0.08), (3, 0.07), (4, 0.07),
    (5, 0.06), (6, 0.05), (16, 0.05), (17, 0.05), (30, 0.04),
    *[(i, 0.01) for i in range(7, 41) if i not in {16, 17, 30}],
]
_SIM_INDICES  = [t[0] for t in _SIMULATION_WEIGHTS]
_SIM_WEIGHTS  = [t[1] for t in _SIMULATION_WEIGHTS]


@dataclass
class DetectionResult:
    class_id: int
    gloss: str               # English sign label
    confidence: float        # 0.0 – 1.0
    box: Optional[List[float]] = None  # [x1, y1, x2, y2] in pixel coords


class NSLModel:
    """
    Wraps YOLOv8 for NSL sign detection.
    Falls back to weighted-random simulation when no weights file is available.
    """

    def __init__(self) -> None:
        self._model = None
        self._simulation = settings.simulation_mode

        if not self._simulation:
            self._load_model()
        else:
            logger.warning(
                "NSL_MODEL_PATH not set or file not found. "
                "Running in SIMULATION MODE — random sign detection. "
                "Provide a YOLOv8 .pt file trained on the Pioneer NSL Dataset "
                "to enable real inference."
            )

    def _load_model(self) -> None:
        """Load YOLOv8 weights (CPU or CUDA, auto-detected)."""
        try:
            from ultralytics import YOLO  # type: ignore
            model_path = Path(settings.nsl_model_path)
            logger.info(f"Loading NSL YOLOv8 model from: {model_path}")
            self._model = YOLO(str(model_path))
            logger.info("✓ NSL YOLOv8 model loaded successfully.")
        except Exception as exc:
            logger.error(f"Failed to load YOLOv8 model: {exc}. Falling back to simulation mode.")
            self._model = None
            self._simulation = True

    def predict(self, image_np: np.ndarray) -> Optional[DetectionResult]:
        """
        Run inference on a preprocessed 640×640 RGB numpy array.

        Args:
            image_np: uint8 array, shape (640, 640, 3), RGB channel order.

        Returns:
            DetectionResult for the top-confidence detection, or None if no
            sign is detected above the confidence threshold.
        """
        if self._simulation or self._model is None:
            return self._simulate()

        return self._yolo_predict(image_np)

    def _yolo_predict(self, image_np: np.ndarray) -> Optional[DetectionResult]:
        """
        Real YOLOv8 inference on a preprocessed image.

        The model is expected to produce bounding boxes where each box's
        class index maps into NSL_DICTIONARY.
        """
        try:
            # ultralytics expects BGR or RGB numpy array — it auto-converts
            results = self._model.predict(
                source=image_np,
                imgsz=640,
                conf=0.45,      # confidence threshold (tuned for NSL dataset)
                iou=0.5,        # NMS IoU threshold
                verbose=False,
            )

            if not results or len(results[0].boxes) == 0:
                logger.info("YOLOv8: no detections above confidence threshold.")
                return None

            # Take highest-confidence box
            boxes = results[0].boxes
            best_idx = int(boxes.conf.argmax())
            class_id = int(boxes.cls[best_idx].item())
            confidence = float(boxes.conf[best_idx].item())
            xyxy = boxes.xyxy[best_idx].tolist()

            gloss = NSL_DICTIONARY.get(class_id, f"Unknown_class_{class_id}")
            logger.info(
                f"YOLOv8 detection: class_id={class_id}, gloss='{gloss}', conf={confidence:.3f}"
            )

            return DetectionResult(
                class_id=class_id,
                gloss=gloss,
                confidence=confidence,
                box=xyxy,
            )

        except Exception as exc:
            logger.error(f"YOLOv8 inference error: {exc}")
            return None

    def _simulate(self) -> DetectionResult:
        """
        Weighted-random simulation used when no model weights are available.
        Returns a plausible NSL sign for frontend development / demo mode.
        """
        class_id = random.choices(_SIM_INDICES, weights=_SIM_WEIGHTS, k=1)[0]
        confidence = round(random.uniform(0.62, 0.97), 3)
        gloss = NSL_DICTIONARY[class_id]
        logger.debug(f"[SIMULATION] class_id={class_id}, gloss='{gloss}', conf={confidence}")
        return DetectionResult(class_id=class_id, gloss=gloss, confidence=confidence)


# ---------------------------------------------------------------------------
# Module-level singleton — loaded once at startup via lifespan
# ---------------------------------------------------------------------------
_model_instance: Optional[NSLModel] = None


def get_model() -> NSLModel:
    global _model_instance
    if _model_instance is None:
        _model_instance = NSLModel()
    return _model_instance


def load_model() -> None:
    """Called from FastAPI lifespan to warm up the model at startup."""
    get_model()
    logger.info("NSL model ready.")
