// src/components/AudioPlayer.tsx
import { useEffect } from 'react'
import { Volume2, VolumeX, ChevronDown } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { useAudio } from '../hooks/useAudio'

export default function AudioPlayer() {
  const {
    audioSettings,
    setAudioSettings,
    availableVoices,
    isSpeaking,
    highContrast,
  } = useAppStore()
  const { stop } = useAudio()

  // Load voices on mount
  useEffect(() => {
    const load = () => {
      const voices = window.speechSynthesis?.getVoices() ?? []
      if (voices.length) useAppStore.getState().setAvailableVoices(voices)
    }
    load()
    window.speechSynthesis?.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', load)
  }, [])

  const glassClass = highContrast
    ? 'bg-black border-2 border-white'
    : 'bg-white/5 backdrop-blur-md border border-white/10'

  return (
    <div className={`rounded-2xl p-4 ${glassClass}`}>
      <div className="flex items-center gap-2 mb-3">
        <Volume2 className="w-4 h-4 text-brand-400" />
        <span className="text-xs font-mono text-white/50 uppercase tracking-widest">Audio Settings</span>
        {isSpeaking && (
          <div className="ml-auto flex items-center gap-1">
            {[0,1,2,3].map((i) => (
              <div
                key={i}
                className="w-0.5 bg-brand-400 rounded-full animate-wave"
                style={{ height: '16px', animationDelay: `${i * 0.15}s` }}
              />
            ))}
            <button
              onClick={stop}
              className="ml-2 p-1 rounded-lg text-white/40 hover:text-white transition-colors"
              title="Stop speaking"
            >
              <VolumeX className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {/* Voice selector */}
        <div className="relative">
          <select
            value={audioSettings.voiceIndex}
            onChange={(e) => setAudioSettings({ voiceIndex: Number(e.target.value) })}
            className="w-full appearance-none bg-surface-700 border border-white/10 text-white/80 text-sm font-body rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:border-brand-500 transition-colors cursor-pointer"
          >
            {availableVoices.length === 0 && (
              <option value={0}>Default voice</option>
            )}
            {availableVoices.map((v, i) => (
              <option key={i} value={i}>
                {v.name} {v.lang ? `(${v.lang})` : ''}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
        </div>

        {/* Volume */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/40 font-body w-14 shrink-0">Volume</span>
          <input
            type="range" min={0} max={1} step={0.05}
            value={audioSettings.volume}
            onChange={(e) => setAudioSettings({ volume: Number(e.target.value) })}
            className="flex-1 accent-brand-500 cursor-pointer h-1.5 rounded-full bg-surface-600"
          />
          <span className="text-xs text-white/40 font-mono w-8 text-right">
            {Math.round(audioSettings.volume * 100)}%
          </span>
        </div>

        {/* Rate */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/40 font-body w-14 shrink-0">Speed</span>
          <input
            type="range" min={0.5} max={2} step={0.1}
            value={audioSettings.rate}
            onChange={(e) => setAudioSettings({ rate: Number(e.target.value) })}
            className="flex-1 accent-brand-500 cursor-pointer h-1.5 rounded-full bg-surface-600"
          />
          <span className="text-xs text-white/40 font-mono w-8 text-right">
            {audioSettings.rate.toFixed(1)}×
          </span>
        </div>
      </div>
    </div>
  )
}
