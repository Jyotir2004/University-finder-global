import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import ChatMessage from './ChatMessage'
import VoiceRecorder from './VoiceRecorder'

export default function ChatWindow({
  compact = false,
  className = '',
  showQuickPrompts = true,
}) {
  const {
    messages,
    chatLoading,
    chatError,
    setChatError,
    chatWarning,
    setChatWarning,
    voiceEnabled,
    setVoiceEnabled,
    sendMessage,
    resetChat,
    lastAgents,
  } = useApp()

  const [input, setInput] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, chatLoading])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim() || chatLoading) return
    const text = input
    setInput('')
    await sendMessage(text, 'text')
  }

  const handleVoiceText = async (transcript) => {
    if (!transcript?.trim()) return
    await sendMessage(transcript, 'voice')
  }

  const quickPrompts = [
    "My name is Alex. I want a Master's in AI in Germany",
    'Find scholarships for my profile',
    'Show my universities on the map',
    'Create an application roadmap',
  ]

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-card ${
        compact ? 'h-[520px]' : 'h-[calc(100vh-11rem)] min-h-[540px]'
      } ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-500 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Global University AI Assistant
            </h3>
            <p className="text-[11px] text-slate-500">
              Online · Text & Voice · {lastAgents.length} active agent{lastAgents.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            title={voiceEnabled ? 'Auto-play voice responses ON' : 'Auto-play voice responses OFF'}
            className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-semibold transition ${
              voiceEnabled
                ? 'border-brand-200 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            {voiceEnabled ? <Volume2 className="h-3.5 w-3.5 shrink-0" /> : <VolumeX className="h-3.5 w-3.5 shrink-0" />}
            <span className="hidden sm:inline">{voiceEnabled ? 'Voice On' : 'Muted'}</span>
          </button>
          <button
            type="button"
            onClick={resetChat}
            title="Clear conversation and start fresh"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 thin-scroll">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} msg={msg} />
        ))}

        {chatLoading && (
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <span>AI agents are analyzing your request...</span>
          </div>
        )}

        {(chatError || chatWarning) && (
          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
              chatError
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">{chatError || chatWarning}</div>
            <button
              type="button"
              onClick={() => {
                setChatError(null)
                setChatWarning(null)
              }}
              className="text-[11px] font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick prompts */}
      {showQuickPrompts && messages.length <= 2 && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-200/70 bg-white/80 px-4 py-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              disabled={chatLoading}
              onClick={() => sendMessage(p, 'text')}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-3"
      >
        <VoiceRecorder
          onTranscribed={handleVoiceText}
          onError={(err) => setChatWarning(err)}
          disabled={chatLoading}
        />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your answer or tap the mic..."
          disabled={chatLoading}
          className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <button
          type="submit"
          disabled={!input.trim() || chatLoading}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition hover:bg-brand-700 disabled:bg-slate-300"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  )
}
