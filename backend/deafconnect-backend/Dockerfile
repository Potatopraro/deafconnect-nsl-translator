# ── DeafConnect Backend — Dockerfile ─────────────────────────────────────────
#
# Multi-stage build:
#   Stage 1 (builder) — install Python deps into a venv
#   Stage 2 (runtime) — copy venv + app code into a slim image
#
# Usage:
#   docker build -t deafconnect-backend .
#   docker run -p 8000:8000 --env-file .env deafconnect-backend
#
# GPU support (NVIDIA CUDA):
#   Change the base image to pytorch/pytorch:2.2.2-cuda11.8-cudnn8-runtime
#   and install the CUDA-enabled torch wheel instead.

# ── Stage 1: dependency builder ───────────────────────────────────────────────
FROM python:3.11-slim AS builder

# System build dependencies (OpenCV headless, gTTS, etc.)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

# Create a virtual environment for clean isolation
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Install Python dependencies
COPY requirements.txt .
RUN pip install --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# ── Stage 2: runtime image ────────────────────────────────────────────────────
FROM python:3.11-slim AS runtime

LABEL maintainer="DeafConnect Team"
LABEL description="DeafConnect NSL Translation & AI Chatbot Backend"
LABEL version="1.0.0"

# Runtime system libraries (OpenCV headless needs these)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Copy virtual environment from builder
COPY --from=builder /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Create non-root user for security
RUN groupadd -r deafconnect && \
    useradd -r -g deafconnect -d /app -s /sbin/nologin deafconnect

WORKDIR /app

# Copy application source
COPY --chown=deafconnect:deafconnect . .

# Create required directories and set permissions
RUN mkdir -p static/audio logs models && \
    chown -R deafconnect:deafconnect /app

# Switch to non-root user
USER deafconnect

# Expose API port
EXPOSE 8000

# Health check — polls /health every 30 s
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Default command
CMD ["uvicorn", "main:app", \
     "--host", "0.0.0.0", \
     "--port", "8000", \
     "--workers", "2", \
     "--log-level", "info"]
