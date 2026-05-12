# DeafConnect — NSL Translation & AI Chatbot

A production-ready React + TypeScript + TailwindCSS application for Nigerian Sign Language (NSL) translation and AI-powered conversation.

## Features

- 📷 **Live Camera Module** — react-webcam with front/back switching, torch toggle, and real-time hand landmark overlay
- 🤲 **MediaPipe Hands** — Real-time hand skeleton drawn on canvas via CDN (falls back to guide-box overlay)
- 🔤 **Translation Mode** — Capture a sign frame → send to backend → receive text + audio
- 💬 **AI Chatbot Mode** — Type or sign-to-text chat with the AI, auto-spoken replies
- 🔊 **Web Speech API** — Voice selector, volume slider, rate slider, re-speak button
- ♿ **Accessibility** — High contrast mode, keyboard navigation, semantic HTML
- 📱 **Responsive** — Works on mobile, tablet, desktop
- 🎨 **Glassmorphism health-tech aesthetic** — Deep teal/green palette, custom fonts, mesh gradients

## Tech Stack

| Layer | Library |
|---|---|
| Framework | React 18 + TypeScript |
| Bundler | Vite 5 |
| Styling | TailwindCSS 3 |
| State | Zustand |
| Camera | react-webcam |
| Hand Tracking | MediaPipe Hands (CDN) |
| Audio | Web Speech API |
| Icons | lucide-react |

## Quick Start

```bash
# Install dependencies
npm install

# Copy env file and configure
cp .env.example .env

# Start dev server (mock API enabled by default)
npm run dev
```

Open http://localhost:3000

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_USE_MOCK` | `true` | Use built-in mock API (no backend needed) |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Your backend URL |

## Backend API Contract

### POST `/api/translate`
```
Content-Type: multipart/form-data
Body: { image: <Blob> }

Response: {
  text: string        // e.g. "Hello"
  audio_url?: string  // optional: "/audio/hello.mp3"
  confidence?: number // optional: 0.0–1.0
}
```

### POST `/api/chat`
```
Content-Type: application/json
Body: { message: string }

Response: {
  reply: string       // AI response text
  audio_url?: string  // optional audio
}
```

## Project Structure

```
src/
├── components/
│   ├── Camera.tsx          # Webcam + canvas landmark overlay
│   ├── ChatWindow.tsx      # Chat history + input + sign-to-chat
│   ├── TranslationPanel.tsx # NSL translation UI
│   ├── AudioPlayer.tsx     # Voice/volume/rate controls
│   └── ErrorToast.tsx      # Global error notifications
├── hooks/
│   ├── useAudio.ts         # Web Speech API hook
│   └── useHandLandmarks.ts # MediaPipe Hands + fallback overlay
├── services/
│   └── api.ts              # fetch wrappers + mock stubs
├── store/
│   └── appStore.ts         # Zustand global state
├── types/
│   └── index.ts            # TypeScript interfaces
├── App.tsx                 # Root layout + mode selector + header
├── main.tsx
└── index.css
```

## Deploying

```bash
npm run build
# Output in dist/ — deploy to any static host (Vercel, Netlify, etc.)
# Point your backend proxy to VITE_API_BASE_URL
```

## Accessibility Notes

- Toggle **High Contrast** mode via the ◑ button in the header
- Toggle **Dark/Light** mode via the ☀/🌙 button
- All interactive elements are keyboard-accessible
- Live camera is labelled with `LIVE` indicator for screen readers

## License

MIT
