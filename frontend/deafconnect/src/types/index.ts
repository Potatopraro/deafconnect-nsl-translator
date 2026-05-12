// src/types/index.ts

export type AppMode = 'translation' | 'chatbot'

export type CameraFacing = 'user' | 'environment'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  audioUrl?: string
  timestamp: Date
  isLoading?: boolean
}

export interface TranslationResult {
  text: string
  audioUrl?: string
  confidence?: number
}

export interface AudioSettings {
  voiceIndex: number
  volume: number
  rate: number
  pitch: number
}

export interface AppState {
  // Mode
  mode: AppMode
  setMode: (mode: AppMode) => void

  // Camera
  isCameraOn: boolean
  setCameraOn: (on: boolean) => void
  cameraFacing: CameraFacing
  setCameraFacing: (facing: CameraFacing) => void
  isTorchOn: boolean
  setTorchOn: (on: boolean) => void
  isCapturing: boolean
  setCapturing: (on: boolean) => void

  // Translation
  translationResult: TranslationResult | null
  setTranslationResult: (result: TranslationResult | null) => void
  isTranslating: boolean
  setTranslating: (on: boolean) => void

  // Chat
  chatHistory: ChatMessage[]
  addMessage: (msg: ChatMessage) => void
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void
  clearChat: () => void
  isSignToChat: boolean
  setSignToChat: (on: boolean) => void

  // Audio
  audioSettings: AudioSettings
  setAudioSettings: (settings: Partial<AudioSettings>) => void
  availableVoices: SpeechSynthesisVoice[]
  setAvailableVoices: (voices: SpeechSynthesisVoice[]) => void
  isSpeaking: boolean
  setSpeaking: (on: boolean) => void

  // High contrast
  highContrast: boolean
  toggleHighContrast: () => void

  // Error
  error: string | null
  setError: (err: string | null) => void
}
