# DeafConnect Backend

Python FastAPI server for Nigerian Sign Language (NSL) translation and AI-powered chatbot.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│  NSL-2-AUDIO Pipeline                                                │
│                                                                      │
│  Image Upload (640×640)                                              │
│       │                                                              │
│       ▼                                                              │
│  OpenCV / Pillow Preprocessing ──── blur detection (Laplacian)       │
│       │                                                              │
│       ▼                                                              │
│  YOLOv8 Inference ──── Pioneer NSL Dataset (5 000 imgs, 137 classes) │
│       │                                                              │
│       ▼                                                              │
│  NSL Dictionary (class_id → English gloss)                           │
│       │                                                              │
│       ├──── optional ──── seq2seq → Yoruba / Hausa / Igbo            │
│       │                                                              │
│       ▼                                                              │
│  gTTS MP3  ──── /static/audio/<hash>.mp3                             │
│       │                                                              │
│       ▼                                                              │
│  JSON Response: { text, audio_url, confidence, blur_warning }        │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer        | Library / Service                              |
|--------------|------------------------------------------------|
| Web API      | FastAPI 0.111 + Uvicorn                       |
| ML Inference | YOLOv8 (ultralytics) + PyTorch                |
| Image I/O    | OpenCV headless + Pillow                      |
| Gen AI       | Google Gemini 1.5 Flash **or** GPT-4o-mini   |
| TTS          | gTTS (Google Text-to-Speech)                  |
| Scheduling   | APScheduler (audio cleanup every 24 h)        |
| Logging      | loguru (rotating file + coloured stdout)      |
| Tests        | pytest + FastAPI TestClient                   |
| Container    | Docker (multi-stage) + docker-compose         |

---

## Quick Start (Local)

### 1. Clone & enter directory
```bash
git clone https://github.com/your-org/deafconnect-backend
cd deafconnect-backend
```

### 2. Create virtual environment
```bash
python3.11 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
```

### 3. Install dependencies
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Configure environment
```bash
cp .env.example .env
# Edit .env — set GEMINI_API_KEY and optionally NSL_MODEL_PATH
```

### 5. Run the server
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Open **http://localhost:8000/docs** for the interactive API explorer.

---

## Docker

### Build & run (single container)
```bash
docker build -t deafconnect-backend .
docker run -p 8000:8000 --env-file .env deafconnect-backend
```

### Docker Compose (recommended)
```bash
docker compose up --build
```

This mounts `static/audio` and `logs` as named volumes so generated files
persist across restarts. Your custom `.pt` model in `./models/` is mounted
read-only into the container.

---

## Environment Variables

| Variable             | Default           | Description                                              |
|----------------------|-------------------|----------------------------------------------------------|
| `AI_PROVIDER`        | `gemini`          | `gemini` or `openai`                                     |
| `GEMINI_API_KEY`     | —                 | **Required** for Gemini. Get at aistudio.google.com      |
| `OPENAI_API_KEY`     | —                 | Required only if `AI_PROVIDER=openai`                    |
| `NSL_MODEL_PATH`     | *(empty)*         | Path to YOLOv8 `.pt` weights. Empty = simulation mode   |
| `TTS_LANGUAGE`       | `en`              | gTTS language: `en`, `yo`, `ha`, `ig`                   |
| `CORS_ORIGINS`       | `localhost:5173,...` | Comma-separated allowed frontend origins              |
| `AUDIO_MAX_AGE_HOURS`| `24`              | Delete audio files older than this many hours            |
| `DEBUG`              | `true`            | Enables hot-reload and verbose logging                   |

---

## API Endpoints

### `POST /api/translate`
Upload a hand-sign image and receive the translated English text + audio.

```bash
curl -X POST http://localhost:8000/api/translate \
  -F "image=@hand_sign.jpg"
```

**Response:**
```json
{
  "success": true,
  "text": "Hello",
  "audio_url": "/static/audio/abc123ef.mp3",
  "confidence": 0.934,
  "blur_warning": false,
  "simulation_mode": true
}
```

---

### `POST /api/chat`
Send a text message and receive an AI reply + audio.

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is Nigerian Sign Language?", "language": "en"}'
```

**Response:**
```json
{
  "reply": "Nigerian Sign Language (NSL) is the primary sign language used by the Deaf community in Nigeria...",
  "audio_url": "/static/audio/d9f1a2b3.mp3"
}
```

---

### `WS /ws/chat`
WebSocket endpoint for real-time streaming chat.

```javascript
const ws = new WebSocket("ws://localhost:8000/ws/chat");

ws.onopen = () => ws.send(JSON.stringify({ message: "Hello!", language: "en" }));

ws.onmessage = ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.type === "token") process.stdout.write(msg.data);  // streaming
  if (msg.type === "done") console.log("\nAudio:", msg.audio_url);
  if (msg.type === "error") console.error(msg.detail);
};
```

---

### `GET /health`
```json
{
  "status": "ok",
  "python": "3.11.8",
  "platform": "Linux",
  "ai_provider": "gemini",
  "nsl_model": "simulation",
  "tts": "gtts",
  "audio_dir": "ok",
  "simulation_mode": true
}
```

---

## Running Tests

```bash
pip install pytest pytest-asyncio httpx
pytest tests/ -v
```

---

## Simulation Mode

When `NSL_MODEL_PATH` is empty or the file doesn't exist, the backend enters
**simulation mode**: it returns weighted-random NSL signs from the 137-class
vocabulary. This lets you develop and test the frontend without GPU hardware
or model weights.

Set `simulation_mode: true` check in the `/health` response to confirm.

---

## Connecting the Frontend

In the DeafConnect React app:

```bash
# deafconnect-frontend/.env
VITE_USE_MOCK=false
VITE_API_BASE_URL=http://localhost:8000
```

The Vite dev server proxies `/api/*` to `http://localhost:8000` via `vite.config.ts`.

---

## NSL Model Training

See **[models/README.md](models/README.md)** for full instructions on:
- Accessing the Pioneer NSL Dataset (5 000 images, 137 classes)
- Training a YOLOv8 model with the correct augmentation settings
- The NSL-2-AUDIO multilingual pipeline (EN → Yoruba / Hausa / Igbo)

---

## Project Structure

```
deafconnect-backend/
├── main.py                  # FastAPI app, lifespan, middleware
├── config.py                # Pydantic settings (reads .env)
├── requirements.txt
├── Dockerfile               # Multi-stage production image
├── docker-compose.yml
├── .env.example
├── models/
│   ├── nsl_model.py         # YOLOv8 loader + NSL dictionary + simulation
│   ├── ai_chat.py           # Gemini / OpenAI provider + system prompt
│   └── README.md            # Model training guide
├── routers/
│   ├── translate.py         # POST /api/translate
│   ├── chat.py              # POST /api/chat + WS /ws/chat
│   └── health.py            # GET /health
├── utils/
│   ├── image_processing.py  # OpenCV/Pillow preprocessing + blur detection
│   ├── tts.py               # gTTS wrapper + NSL-2-AUDIO language stubs
│   ├── cleanup.py           # Scheduled audio file deletion
│   └── logger.py            # loguru structured logging
├── tests/
│   └── test_translate.py    # pytest test suite
├── static/
│   └── audio/               # Generated MP3 files (gitignored)
└── logs/                    # Rotating log files (gitignored)
```

---

## License

MIT
