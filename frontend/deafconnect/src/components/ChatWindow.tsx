// src/components/ChatWindow.tsx
import { useRef, useEffect, useState, useCallback } from 'react'
import {
  Send, Volume2, VideoIcon, VideoOff,
  Trash2, Bot, User, Loader2, Sparkles
} from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { useAudio } from '../hooks/useAudio'
import { api } from '../services/api'
import Camera from './Camera'

let idCounter = 0
const uid = () => `msg_${Date.now()}_${idCounter++}`

// Skeleton loader for AI message
function MessageSkeleton() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="w-8 h-8 rounded-xl bg-brand-900/60 border border-brand-700/40 flex items-center justify-center shrink-0 mt-0.5">
        <Bot className="w-4 h-4 text-brand-400" />
      </div>
      <div className="flex-1 pt-1 space-y-2">
        <div className="h-3.5 bg-white/8 rounded-full w-3/4 animate-shimmer bg-[length:200%_100%] bg-gradient-to-r from-white/5 via-white/12 to-white/5" />
        <div className="h-3.5 bg-white/8 rounded-full w-1/2 animate-shimmer bg-[length:200%_100%] bg-gradient-to-r from-white/5 via-white/12 to-white/5" style={{ animationDelay: '0.15s' }} />
        <div className="h-3.5 bg-white/8 rounded-full w-2/3 animate-shimmer bg-[length:200%_100%] bg-gradient-to-r from-white/5 via-white/12 to-white/5" style={{ animationDelay: '0.3s' }} />
      </div>
    </div>
  )
}

export default function ChatWindow() {
  const {
    chatHistory, addMessage, updateMessage, clearChat,
    isSignToChat, setSignToChat,
    isCameraOn,
    highContrast,
  } = useAppStore()

  const { speak, playAudioUrl } = useAudio()
  const [inputText, setInputText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  const handleSpeakMessage = useCallback((text: string, audioUrl?: string) => {
    if (audioUrl) playAudioUrl(audioUrl, text)
    else speak(text)
  }, [speak, playAudioUrl])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isSending) return
    setIsSending(true)
    setInputText('')

    const userMsg = { id: uid(), role: 'user' as const, text: text.trim(), timestamp: new Date() }
    addMessage(userMsg)

    const loadingId = uid()
    addMessage({ id: loadingId, role: 'assistant', text: '', timestamp: new Date(), isLoading: true })

    try {
      const data = await api.sendChatMessage(text.trim())
      updateMessage(loadingId, { text: data.reply, audioUrl: data.audio_url, isLoading: false })
      // Auto-speak reply
      if (data.audio_url) playAudioUrl(data.audio_url, data.reply)
      else speak(data.reply)
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Failed to reach AI backend.'
      updateMessage(loadingId, {
        text: `⚠ ${errMsg}`,
        isLoading: false,
      })
    } finally {
      setIsSending(false)
    }
  }, [isSending, addMessage, updateMessage, speak, playAudioUrl])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(inputText)
    }
  }

  // Sign-to-chat capture handler
  const handleSignCapture = useCallback(async (blob: Blob) => {
    useAppStore.getState().setTranslating(true)
    try {
      const data = await api.translateSign(blob)
      setInputText((prev) => (prev ? prev + ' ' + data.text : data.text))
      inputRef.current?.focus()
    } catch (err) {
      useAppStore.getState().setError(err instanceof Error ? err.message : 'Sign translation failed')
    } finally {
      useAppStore.getState().setTranslating(false)
    }
  }, [])

  const glass = highContrast
    ? 'bg-black border-2 border-white'
    : 'bg-white/5 backdrop-blur-md border border-white/10'

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Sign-to-chat camera panel */}
      {isSignToChat && (
        <div className={`rounded-2xl p-3 ${glass} animate-slide-up`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono text-brand-400 uppercase tracking-widest">Sign → Chat</span>
            <button
              onClick={() => { setSignToChat(false); useAppStore.getState().setCameraOn(false) }}
              className="text-white/40 hover:text-white transition-colors text-xs font-body"
            >
              Close
            </button>
          </div>
          <Camera onCapture={handleSignCapture} showCaptureButton={true} compact={true} />
        </div>
      )}

      {/* Chat history */}
      <div
        className={`flex-1 overflow-y-auto rounded-2xl p-4 space-y-4 min-h-0 ${glass}`}
        style={{ maxHeight: isSignToChat ? '280px' : '420px' }}
      >
        {chatHistory.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center gap-4 py-8 text-center animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-brand-900/40 border border-brand-700/30 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-brand-400" />
            </div>
            <div>
              <p className="text-white/60 font-body font-medium">Start a conversation</p>
              <p className="text-white/30 font-body text-sm mt-1">
                Type a message or use Sign to Chat to translate NSL
              </p>
            </div>
          </div>
        )}

        {chatHistory.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 animate-slide-up ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                msg.role === 'user'
                  ? 'bg-brand-600/30 border border-brand-500/40'
                  : 'bg-brand-900/60 border border-brand-700/40'
              }`}
            >
              {msg.role === 'user'
                ? <User className="w-4 h-4 text-brand-300" />
                : <Bot className="w-4 h-4 text-brand-400" />
              }
            </div>

            {/* Bubble */}
            {msg.isLoading ? (
              <MessageSkeleton />
            ) : (
              <div className={`flex flex-col gap-1 max-w-[78%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`px-4 py-2.5 rounded-2xl font-body text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-brand-600/30 text-brand-100 border border-brand-500/30 rounded-tr-sm'
                      : 'bg-white/8 text-white/85 border border-white/10 rounded-tl-sm'
                  }`}
                >
                  {msg.text}
                </div>
                <div className="flex items-center gap-2 px-1">
                  <span className="text-white/20 text-xs font-mono">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {msg.role === 'assistant' && msg.text && !msg.text.startsWith('⚠') && (
                    <button
                      onClick={() => handleSpeakMessage(msg.text, msg.audioUrl)}
                      title="Speak this reply"
                      className="p-1 rounded-lg text-white/30 hover:text-brand-400 transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input row */}
      <div className={`rounded-2xl p-3 ${glass}`}>
        <div className="flex gap-2 items-end">
          {/* Sign to chat toggle */}
          <button
            onClick={() => {
              const next = !isSignToChat
              setSignToChat(next)
              if (next && !isCameraOn) useAppStore.getState().setCameraOn(true)
              if (!next) useAppStore.getState().setCameraOn(false)
            }}
            title={isSignToChat ? 'Stop signing' : 'Sign to Chat'}
            className={`p-2.5 rounded-xl border transition-all duration-200 shrink-0 ${
              isSignToChat
                ? 'bg-brand-500/20 text-brand-300 border-brand-500/40'
                : 'bg-surface-700 text-white/50 border-white/10 hover:text-white'
            }`}
          >
            {isSignToChat ? <VideoIcon className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          </button>

          <textarea
            ref={inputRef}
            rows={1}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message or use Sign to Chat…"
            className="flex-1 bg-transparent text-white/85 font-body text-sm placeholder-white/25 resize-none focus:outline-none leading-relaxed py-2.5 max-h-28 overflow-auto"
            style={{ minHeight: '40px' }}
          />

          <button
            onClick={() => sendMessage(inputText)}
            disabled={!inputText.trim() || isSending}
            className="p-2.5 rounded-xl bg-brand-500 text-white hover:bg-brand-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 shrink-0 shadow-lg shadow-brand-900/40"
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>

        {/* Footer */}
        {chatHistory.length > 0 && (
          <div className="flex justify-end mt-2 pt-2 border-t border-white/5">
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 text-xs text-white/25 hover:text-red-400 transition-colors font-body"
            >
              <Trash2 className="w-3 h-3" />
              Clear chat
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
