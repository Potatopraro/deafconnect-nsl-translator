// src/hooks/useAudio.ts
import { useCallback, useEffect } from 'react'
import { useAppStore } from '../store/appStore'

export function useAudio() {
  const { audioSettings, availableVoices, setAvailableVoices, setSpeaking } = useAppStore()

  // Load available voices
  useEffect(() => {
    const load = () => {
      const voices = window.speechSynthesis?.getVoices() ?? []
      if (voices.length) setAvailableVoices(voices)
    }
    load()
    window.speechSynthesis?.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', load)
  }, [setAvailableVoices])

  const speak = useCallback(
    (text: string) => {
      if (!window.speechSynthesis) return
      window.speechSynthesis.cancel()
      const utt = new SpeechSynthesisUtterance(text)
      const voice = availableVoices[audioSettings.voiceIndex] ?? null
      if (voice) utt.voice = voice
      utt.volume = audioSettings.volume
      utt.rate = audioSettings.rate
      utt.pitch = audioSettings.pitch
      utt.onstart = () => setSpeaking(true)
      utt.onend = () => setSpeaking(false)
      utt.onerror = () => setSpeaking(false)
      window.speechSynthesis.speak(utt)
    },
    [audioSettings, availableVoices, setSpeaking]
  )

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }, [setSpeaking])

  const playAudioUrl = useCallback(
    async (url: string, fallbackText?: string) => {
      try {
        const audio = new Audio(url)
        audio.volume = audioSettings.volume
        audio.onplay = () => setSpeaking(true)
        audio.onended = () => setSpeaking(false)
        audio.onerror = () => {
          setSpeaking(false)
          if (fallbackText) speak(fallbackText)
        }
        await audio.play()
      } catch {
        if (fallbackText) speak(fallbackText)
      }
    },
    [audioSettings.volume, setSpeaking, speak]
  )

  return { speak, stop, playAudioUrl }
}
