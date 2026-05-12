# tests/test_translate.py
"""
Pytest test suite for the /api/translate endpoint.

Run with:
    pytest tests/ -v
"""

from __future__ import annotations

import io
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from main import app

client = TestClient(app)


def _make_jpeg(width: int = 320, height: int = 240) -> bytes:
    """Generate a minimal valid JPEG for testing."""
    img = Image.fromarray(
        np.random.randint(0, 255, (height, width, 3), dtype=np.uint8)
    )
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def _make_tiny_jpeg() -> bytes:
    """Generate a too-small JPEG (< MIN_DIMENSION)."""
    img = Image.fromarray(np.zeros((10, 10, 3), dtype=np.uint8))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


# ── Health check ──────────────────────────────────────────────────────────────

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "nsl_model" in data
    assert "ai_provider" in data


# ── Translation endpoint ───────────────────────────────────────────────────────

def test_translate_returns_200_with_valid_image():
    """A normal JPEG upload should return 200 with a text result."""
    jpeg = _make_jpeg()
    with patch("routers.translate.text_to_speech", new_callable=AsyncMock) as mock_tts:
        mock_tts.return_value = "/static/audio/test.mp3"
        response = client.post(
            "/api/translate",
            files={"image": ("test.jpg", io.BytesIO(jpeg), "image/jpeg")},
        )
    assert response.status_code == 200
    data = response.json()
    assert "text" in data
    assert isinstance(data["text"], str)
    assert len(data["text"]) > 0


def test_translate_rejects_non_image():
    """Uploading a text file should return 415."""
    response = client.post(
        "/api/translate",
        files={"image": ("note.txt", io.BytesIO(b"hello"), "text/plain")},
    )
    assert response.status_code == 415


def test_translate_rejects_tiny_image():
    """An image smaller than MIN_DIMENSION should return 422."""
    tiny = _make_tiny_jpeg()
    response = client.post(
        "/api/translate",
        files={"image": ("tiny.jpg", io.BytesIO(tiny), "image/jpeg")},
    )
    assert response.status_code == 422


def test_translate_rejects_empty_file():
    """An empty upload should return 400."""
    response = client.post(
        "/api/translate",
        files={"image": ("empty.jpg", io.BytesIO(b""), "image/jpeg")},
    )
    assert response.status_code == 400


def test_translate_simulation_mode_flag():
    """Simulation mode should be reflected in the response."""
    jpeg = _make_jpeg()
    with patch("routers.translate.text_to_speech", new_callable=AsyncMock) as mock_tts:
        mock_tts.return_value = "/static/audio/test.mp3"
        response = client.post(
            "/api/translate",
            files={"image": ("hand.jpg", io.BytesIO(jpeg), "image/jpeg")},
        )
    assert response.status_code == 200
    # In CI (no model weights), simulation_mode should be True
    data = response.json()
    assert isinstance(data.get("simulation_mode"), bool)


def test_translate_blur_warning_on_solid_colour():
    """A solid-colour image (zero variance) should trigger blur_warning=True."""
    img = Image.fromarray(np.zeros((300, 300, 3), dtype=np.uint8))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)

    with patch("routers.translate.text_to_speech", new_callable=AsyncMock) as mock_tts:
        mock_tts.return_value = "/static/audio/test.mp3"
        response = client.post(
            "/api/translate",
            files={"image": ("solid.jpg", buf, "image/jpeg")},
        )
    assert response.status_code == 200
    assert response.json().get("blur_warning") is True


# ── Chat endpoint ──────────────────────────────────────────────────────────────

def test_chat_returns_reply():
    """A valid chat message should return a reply string."""
    with (
        patch("routers.chat.get_provider") as mock_get,
        patch("routers.chat.text_to_speech", new_callable=AsyncMock) as mock_tts,
    ):
        mock_provider = MagicMock()
        mock_provider.chat = AsyncMock(return_value="Hello! I am DeafConnect.")
        mock_get.return_value = mock_provider
        mock_tts.return_value = "/static/audio/reply.mp3"

        response = client.post(
            "/api/chat",
            json={"message": "Hello, who are you?"},
        )

    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert len(data["reply"]) > 0


def test_chat_rejects_empty_message():
    """An empty message should fail pydantic validation."""
    response = client.post("/api/chat", json={"message": ""})
    assert response.status_code == 422


def test_chat_rejects_missing_message():
    """Missing message field should fail validation."""
    response = client.post("/api/chat", json={})
    assert response.status_code == 422


def test_root_endpoint():
    """Root endpoint should return service metadata."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "DeafConnect API"
