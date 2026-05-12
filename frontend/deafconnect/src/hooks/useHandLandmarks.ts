// src/hooks/useHandLandmarks.ts
// Real-time hand landmark drawing via MediaPipe Hands CDN.
// Falls back gracefully if MediaPipe is unavailable.

import { useEffect, useRef, useCallback } from 'react'

interface Point { x: number; y: number; z: number }

// MediaPipe connections for hand skeleton
const HAND_CONNECTIONS: [number, number][] = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],
  [0,17],
]

export function useHandLandmarks(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  active: boolean
) {
  const handsRef = useRef<unknown>(null)
  const rafRef = useRef<number | null>(null)
  const loadedRef = useRef(false)

  const drawLandmarks = useCallback((landmarks: Point[], ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // Draw connections
    ctx.strokeStyle = 'rgba(22,157,120,0.85)'
    ctx.lineWidth = 2
    for (const [a, b] of HAND_CONNECTIONS) {
      const p1 = landmarks[a], p2 = landmarks[b]
      if (!p1 || !p2) continue
      ctx.beginPath()
      ctx.moveTo(p1.x * w, p1.y * h)
      ctx.lineTo(p2.x * w, p2.y * h)
      ctx.stroke()
    }
    // Draw joints
    for (let i = 0; i < landmarks.length; i++) {
      const { x, y } = landmarks[i]
      ctx.beginPath()
      ctx.arc(x * w, y * h, i === 0 ? 6 : 4, 0, Math.PI * 2)
      ctx.fillStyle = i === 0 ? '#169d78' : 'rgba(113,213,181,0.9)'
      ctx.fill()
      ctx.strokeStyle = '#0f2035'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }, [])

  useEffect(() => {
    if (!active) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        ctx?.clearRect(0, 0, canvas.width, canvas.height)
      }
      return
    }

    let destroyed = false

    const initMediaPipe = async () => {
      try {
        // Dynamically load MediaPipe from CDN
        if (!loadedRef.current) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script')
            script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/hands.js'
            script.onload = () => resolve()
            script.onerror = () => reject(new Error('MediaPipe load failed'))
            document.head.appendChild(script)
          })
          loadedRef.current = true
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const HandsClass = (window as any).Hands
        if (!HandsClass) throw new Error('Hands class not found')

        const hands = new HandsClass({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${file}`,
        })

        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 1,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.5,
        })

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        hands.onResults((results: any) => {
          const canvas = canvasRef.current
          const video = videoRef.current
          if (!canvas || !video || destroyed) return

          canvas.width = video.videoWidth || video.clientWidth
          canvas.height = video.videoHeight || video.clientHeight
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.clearRect(0, 0, canvas.width, canvas.height)

          if (results.multiHandLandmarks) {
            for (const landmarks of results.multiHandLandmarks) {
              drawLandmarks(landmarks as Point[], ctx, canvas.width, canvas.height)
            }
          }
        })

        handsRef.current = hands

        const detect = async () => {
          if (destroyed) return
          const video = videoRef.current
          if (video && video.readyState >= 2) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            await (hands as any).send({ image: video })
          }
          rafRef.current = requestAnimationFrame(detect)
        }
        rafRef.current = requestAnimationFrame(detect)
      } catch (err) {
        console.warn('[DeafConnect] MediaPipe unavailable, running without hand landmarks:', err)
        // Fallback: simple animated guide overlay
        const fallbackDraw = () => {
          if (destroyed) return
          const canvas = canvasRef.current
          const video = videoRef.current
          if (!canvas || !video) { rafRef.current = requestAnimationFrame(fallbackDraw); return }
          canvas.width = video.clientWidth
          canvas.height = video.clientHeight
          const ctx = canvas.getContext('2d')
          if (!ctx) { rafRef.current = requestAnimationFrame(fallbackDraw); return }
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          // Draw guide box
          const cx = canvas.width / 2, cy = canvas.height / 2
          const bw = Math.min(canvas.width * 0.55, 280)
          const bh = Math.min(canvas.height * 0.6, 320)
          ctx.strokeStyle = 'rgba(22,157,120,0.5)'
          ctx.lineWidth = 2
          ctx.setLineDash([8, 6])
          ctx.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh)
          ctx.setLineDash([])
          // Corner accents
          const cs = 20
          ctx.strokeStyle = 'rgba(113,213,181,0.9)'
          ctx.lineWidth = 3
          const corners: [number, number, number, number][] = [
            [cx-bw/2, cy-bh/2, cs, cs],
            [cx+bw/2-cs, cy-bh/2, cs, cs],
            [cx-bw/2, cy+bh/2-cs, cs, cs],
            [cx+bw/2-cs, cy+bh/2-cs, cs, cs],
          ]
          for (const [x, y, w, h] of corners) {
            ctx.beginPath(); ctx.moveTo(x, y+h); ctx.lineTo(x, y); ctx.lineTo(x+w, y); ctx.stroke()
          }
          rafRef.current = requestAnimationFrame(fallbackDraw)
        }
        rafRef.current = requestAnimationFrame(fallbackDraw)
      }
    }

    initMediaPipe()

    return () => {
      destroyed = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [active, videoRef, canvasRef, drawLandmarks])
}
