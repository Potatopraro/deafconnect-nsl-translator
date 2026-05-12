// src/services/api.ts
// API service stubs — swap BASE_URL and implement backend to activate real translation/chat.

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

export interface TranslateResponse {
  text: string
  audio_url?: string
  confidence?: number
}

export interface ChatResponse {
  reply: string
  audio_url?: string
}

/**
 * POST /api/translate
 * Sends a captured image blob from the webcam.
 * Receives the predicted NSL sign text + optional audio URL.
 */
export async function translateSign(imageBlob: Blob): Promise<TranslateResponse> {
  const formData = new FormData()
  formData.append('image', imageBlob, 'capture.jpg')

  const res = await fetch(`${BASE_URL}/api/translate`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const body = await res.text().catch(() => 'Unknown error')
    throw new Error(`Translation failed (${res.status}): ${body}`)
  }

  return res.json() as Promise<TranslateResponse>
}

/**
 * POST /api/chat
 * Sends a user message to the AI chatbot.
 * Receives the AI reply text + optional audio URL.
 */
export async function sendChatMessage(message: string): Promise<ChatResponse> {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => 'Unknown error')
    throw new Error(`Chat failed (${res.status}): ${body}`)
  }

  return res.json() as Promise<ChatResponse>
}

/* ─── MOCK IMPLEMENTATIONS (dev/demo) ───────────────────────────────────────
   Replace these with real backend calls above.
   Used when VITE_USE_MOCK=true in .env
*/

const NSL_SIGNS = [
  'Hello', 'Thank you', 'My name is', 'I need help',
  'Good morning', 'Please', 'Yes', 'No', 'Water',
  'Food', 'Doctor', 'Family', 'Love', 'Friend',
]

const AI_REPLIES: Record<string, string> = {
  default: "I'm DeafConnect, your NSL translation assistant. How can I help you today?",
  hello: "Hello! Great to meet you. I can help translate Nigerian Sign Language and answer your questions.",
  help: "Of course! You can use the camera to translate NSL signs, or type your questions here in the chat.",
  name: "I'm DeafConnect — an AI assistant built to bridge communication for the Deaf community in Nigeria.",
}

export async function mockTranslateSign(_blob: Blob): Promise<TranslateResponse> {
  await new Promise((r) => setTimeout(r, 1200 + Math.random() * 600))
  const text = NSL_SIGNS[Math.floor(Math.random() * NSL_SIGNS.length)]
  return { text, confidence: 0.7 + Math.random() * 0.3 }
}

export async function mockSendChatMessage(message: string): Promise<ChatResponse> {
  await new Promise((r) => setTimeout(r, 900 + Math.random() * 700))
  const lower = message.toLowerCase()
  let reply = AI_REPLIES.default
  if (lower.includes('hello') || lower.includes('hi')) reply = AI_REPLIES.hello
  else if (lower.includes('help')) reply = AI_REPLIES.help
  else if (lower.includes('name')) reply = AI_REPLIES.name
  return { reply }
}

/* ─── EXPORT (with mock toggle) ─────────────────────────────────────────── */
const useMock = import.meta.env.VITE_USE_MOCK === 'true' || import.meta.env.DEV

export const api = {
  translateSign: useMock ? mockTranslateSign : translateSign,
  sendChatMessage: useMock ? mockSendChatMessage : sendChatMessage,
}
