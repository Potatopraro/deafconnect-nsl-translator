// src/components/TranslationPanel.tsx
import { useCallback } from 'react'
import { Volume2, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { useAudio } from '../hooks/useAudio'
import { api } from '../services/api'
import Camera from './Camera'

export default function TranslationPanel() {
  const {
    translationResult, setTranslationResult,
    isTranslating, setTranslating,
    highContrast,
    setError,
  } = useAppStore()

  const { speak, playAudioUrl } = useAudio()

  const handleCapture = useCallback(async (blob: Blob) => {
    setTranslating(true)
    setTranslationResult(null)
    try {
      const data = await api.translateSign(blob)
      setTranslationResult({ text: data.text, audioUrl: data.audio_url, confidence: data.confidence })
      // Auto-speak result
      if (data.audio_url) playAudioUrl(data.audio_url, data.text)
      else speak(data.text)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed. Is the backend running?')
    } finally {
      setTranslating(false)
    }
  }, [setTranslating, setTranslationResult, setError, speak, playAudioUrl])

  const glass = highContrast
    ? 'bg-black border-2 border-white'
    : 'bg-white/5 backdrop-blur-md border border-white/10'

  return (
    <div className="flex flex-col gap-4">
      <Camera onCapture={handleCapture} showCaptureButton={true} />

      {/* Result panel */}
      <div className={`rounded-2xl p-4 min-h-[100px] ${glass} transition-all duration-300`}>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-1.5 h-1.5 rounded-full bg-brand-400" />
          <span className="text-xs font-mono text-white/40 uppercase tracking-widest">Translation Result</span>
        </div>

        {!translationResult && !isTranslating && (
          <div className="flex items-center gap-3 py-2">
            <div className="w-10 h-10 rounded-xl bg-surface-700 border border-white/10 flex items-center justify-center">
              <RefreshCw className="w-4 h-4 text-white/20" />
            </div>
            <div>
              <p className="text-white/40 font-body text-sm">No translation yet</p>
              <p className="text-white/20 font-body text-xs">Start camera and capture a sign</p>
            </div>
          </div>
        )}

        {isTranslating && (
          <div className="flex items-center gap-3 py-2 animate-fade-in">
            <div className="flex gap-1">
              {[0,1,2].map((i) => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-brand-400 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
            <p className="text-brand-400 font-body text-sm">Translating your sign…</p>
          </div>
        )}

        {translationResult && !isTranslating && (
          <div className="animate-slide-up">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle className="w-4 h-4 text-brand-400 shrink-0" />
                  <p className="text-2xl font-display font-semibold text-white tracking-tight">
                    {translationResult.text}
                  </p>
                </div>
                {translationResult.confidence !== undefined && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1.5 rounded-full bg-surface-600 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all duration-700"
                        style={{ width: `${Math.round(translationResult.confidence * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-white/30">
                      {Math.round(translationResult.confidence * 100)}% confidence
                    </span>
                  </div>
                )}
              </div>
              <button
                onClick={() => {
                  if (translationResult.audioUrl) playAudioUrl(translationResult.audioUrl, translationResult.text)
                  else speak(translationResult.text)
                }}
                className="p-2.5 rounded-xl bg-brand-600/20 text-brand-400 border border-brand-500/30 hover:bg-brand-600/40 transition-all duration-200 shrink-0"
                title="Speak translation"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tips */}
      <div className={`rounded-xl p-3 ${highContrast ? 'bg-black border-2 border-white' : 'bg-surface-800/60 border border-white/5'}`}>
        <div className="flex gap-2 items-start">
          <AlertCircle className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" />
          <p className="text-xs text-white/30 font-body leading-relaxed">
            For best results, ensure good lighting, keep your hand within the green guide box, and sign slowly.
            MediaPipe hand landmarks are drawn in real-time when available.
          </p>
        </div>
      </div>
    </div>
  )
}
