// src/components/Camera.tsx
import { useRef, useCallback, useEffect } from 'react'
import Webcam from 'react-webcam'
import {
  Camera as CameraIcon, CameraOff, FlipHorizontal,
  Zap, ZapOff, Aperture, Loader2
} from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { useHandLandmarks } from '../hooks/useHandLandmarks'

interface CameraProps {
  onCapture?: (blob: Blob) => void
  showCaptureButton?: boolean
  compact?: boolean
}

export default function Camera({ onCapture, showCaptureButton = true, compact = false }: CameraProps) {
  const {
    isCameraOn, setCameraOn,
    cameraFacing, setCameraFacing,
    isTorchOn, setTorchOn,
    isCapturing, setCapturing,
    isTranslating,
    highContrast,
  } = useAppStore()

  const webcamRef = useRef<Webcam>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  // Use a ref that adapts to Webcam's internal video element
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    if (webcamRef.current?.video) {
      videoRef.current = webcamRef.current.video
    }
  })

  useHandLandmarks(videoRef, canvasRef, isCameraOn)

  const videoConstraints = {
    facingMode: cameraFacing,
    width: { ideal: 1280 },
    height: { ideal: 720 },
  }

  const handleUserMedia = useCallback((stream: MediaStream) => {
    streamRef.current = stream
    // Attempt torch (if supported)
    if (isTorchOn) {
      const track = stream.getVideoTracks()[0]
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      track?.applyConstraints({ advanced: [{ torch: true } as any] }).catch(() => {})
    }
  }, [isTorchOn])

  const handleUserMediaError = useCallback((err: string | DOMException) => {
    console.error('Camera error:', err)
    setCameraOn(false)
    useAppStore.getState().setError(
      typeof err === 'string' ? err : 'Camera access denied. Please check your permissions.'
    )
  }, [setCameraOn])

  const capture = useCallback(async () => {
    if (!webcamRef.current || isTranslating) return
    setCapturing(true)
    try {
      const imageSrc = webcamRef.current.getScreenshot({ width: 640, height: 480 })
      if (!imageSrc) throw new Error('Failed to capture frame')
      const res = await fetch(imageSrc)
      const blob = await res.blob()
      onCapture?.(blob)
    } catch (err) {
      useAppStore.getState().setError('Failed to capture image. Please try again.')
      console.error(err)
    } finally {
      setCapturing(false)
    }
  }, [isTranslating, setCapturing, onCapture])

  const toggleTorch = useCallback(() => {
    const newVal = !isTorchOn
    setTorchOn(newVal)
    const track = streamRef.current?.getVideoTracks()[0]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    track?.applyConstraints({ advanced: [{ torch: newVal } as any] }).catch(() => {})
  }, [isTorchOn, setTorchOn])

  const containerHeight = compact ? 'h-52 sm:h-64' : 'h-64 sm:h-80 md:h-96'

  return (
    <div className={`relative flex flex-col gap-3 ${compact ? '' : ''}`}>
      {/* Camera viewport */}
      <div
        className={`relative ${containerHeight} rounded-2xl overflow-hidden bg-surface-800 border ${
          highContrast ? 'border-white' : 'border-white/10'
        } shadow-2xl`}
      >
        {isCameraOn ? (
          <>
            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              screenshotQuality={0.92}
              videoConstraints={videoConstraints}
              onUserMedia={handleUserMedia}
              onUserMediaError={handleUserMediaError}
              className="w-full h-full object-cover"
              mirrored={cameraFacing === 'user'}
            />
            {/* Landmark / guide canvas */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            {/* Scanning indicator when translating */}
            {isTranslating && (
              <div className="absolute inset-0 flex items-center justify-center bg-surface-900/60 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-2 border-brand-400/30 animate-ping absolute" />
                    <div className="w-16 h-16 rounded-full border-2 border-brand-500 flex items-center justify-center">
                      <Loader2 className="w-7 h-7 text-brand-400 animate-spin" />
                    </div>
                  </div>
                  <p className="text-brand-300 text-sm font-body font-medium tracking-wide">Analyzing sign…</p>
                </div>
              </div>
            )}
            {/* Camera label */}
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-surface-900/70 backdrop-blur-sm border border-white/10 flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
              <span className="text-xs text-brand-300 font-mono font-medium">LIVE</span>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-4">
            <div className="w-16 h-16 rounded-full bg-surface-700 flex items-center justify-center border border-white/10">
              <CameraIcon className="w-7 h-7 text-white/30" />
            </div>
            <div className="text-center">
              <p className="text-white/50 font-body text-sm">Camera is off</p>
              <p className="text-white/25 font-body text-xs mt-0.5">Click Start Camera to begin</p>
            </div>
          </div>
        )}
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Start / Stop */}
        <button
          onClick={() => setCameraOn(!isCameraOn)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-body font-medium text-sm transition-all duration-200 ${
            isCameraOn
              ? 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
              : 'bg-brand-500 text-white hover:bg-brand-600 shadow-lg shadow-brand-900/40'
          }`}
        >
          {isCameraOn ? (
            <><CameraOff className="w-4 h-4" /> Stop Camera</>
          ) : (
            <><CameraIcon className="w-4 h-4" /> Start Camera</>
          )}
        </button>

        {/* Flip camera */}
        {isCameraOn && (
          <button
            onClick={() => setCameraFacing(cameraFacing === 'user' ? 'environment' : 'user')}
            title="Flip camera"
            className="p-2.5 rounded-xl bg-surface-700 text-white/60 hover:text-white hover:bg-surface-600 border border-white/10 transition-all duration-200"
          >
            <FlipHorizontal className="w-4 h-4" />
          </button>
        )}

        {/* Torch */}
        {isCameraOn && (
          <button
            onClick={toggleTorch}
            title={isTorchOn ? 'Turn off torch' : 'Turn on torch'}
            className={`p-2.5 rounded-xl border transition-all duration-200 ${
              isTorchOn
                ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/40 hover:bg-yellow-400/30'
                : 'bg-surface-700 text-white/60 hover:text-white hover:bg-surface-600 border-white/10'
            }`}
          >
            {isTorchOn ? <Zap className="w-4 h-4" /> : <ZapOff className="w-4 h-4" />}
          </button>
        )}

        {/* Capture */}
        {isCameraOn && showCaptureButton && (
          <button
            onClick={capture}
            disabled={isCapturing || isTranslating}
            className="ml-auto flex items-center gap-2 px-5 py-2.5 rounded-xl font-body font-semibold text-sm bg-brand-500 text-white hover:bg-brand-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-brand-900/40 animate-pulse-ring"
          >
            {isCapturing || isTranslating ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Capturing…</>
            ) : (
              <><Aperture className="w-4 h-4" /> Capture & Translate</>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
