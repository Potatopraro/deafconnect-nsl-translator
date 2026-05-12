// src/components/ErrorToast.tsx
import { useEffect } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { useAppStore } from '../store/appStore'

export default function ErrorToast() {
  const { error, setError } = useAppStore()

  useEffect(() => {
    if (!error) return
    const t = setTimeout(() => setError(null), 5000)
    return () => clearTimeout(t)
  }, [error, setError])

  if (!error) return null

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-slide-up">
      <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-red-950/90 backdrop-blur-md border border-red-500/30 shadow-2xl max-w-sm">
        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
        <p className="text-sm text-red-200 font-body flex-1">{error}</p>
        <button
          onClick={() => setError(null)}
          className="text-red-400/60 hover:text-red-300 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
