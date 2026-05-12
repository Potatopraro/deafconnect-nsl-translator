// src/store/appStore.ts
import { create } from 'zustand'
import type { AppState, AppMode, CameraFacing, ChatMessage, TranslationResult, AudioSettings } from '../types'

export const useAppStore = create<AppState>((set) => ({
  // Mode
  mode: 'translation',
  setMode: (mode: AppMode) => set({ mode }),

  // Camera
  isCameraOn: false,
  setCameraOn: (isCameraOn) => set({ isCameraOn }),
  cameraFacing: 'user',
  setCameraFacing: (cameraFacing: CameraFacing) => set({ cameraFacing }),
  isTorchOn: false,
  setTorchOn: (isTorchOn) => set({ isTorchOn }),
  isCapturing: false,
  setCapturing: (isCapturing) => set({ isCapturing }),

  // Translation
  translationResult: null,
  setTranslationResult: (translationResult: TranslationResult | null) => set({ translationResult }),
  isTranslating: false,
  setTranslating: (isTranslating) => set({ isTranslating }),

  // Chat
  chatHistory: [],
  addMessage: (msg: ChatMessage) =>
    set((state) => ({ chatHistory: [...state.chatHistory, msg] })),
  updateMessage: (id: string, updates: Partial<ChatMessage>) =>
    set((state) => ({
      chatHistory: state.chatHistory.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })),
  clearChat: () => set({ chatHistory: [] }),
  isSignToChat: false,
  setSignToChat: (isSignToChat) => set({ isSignToChat }),

  // Audio
  audioSettings: { voiceIndex: 0, volume: 1, rate: 1, pitch: 1 },
  setAudioSettings: (settings: Partial<AudioSettings>) =>
    set((state) => ({ audioSettings: { ...state.audioSettings, ...settings } })),
  availableVoices: [],
  setAvailableVoices: (availableVoices) => set({ availableVoices }),
  isSpeaking: false,
  setSpeaking: (isSpeaking) => set({ isSpeaking }),

  // High contrast
  highContrast: false,
  toggleHighContrast: () => set((state) => ({ highContrast: !state.highContrast })),

  // Error
  error: null,
  setError: (error) => set({ error }),
}))
