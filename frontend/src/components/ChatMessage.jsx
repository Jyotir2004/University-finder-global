import React from 'react'
import { Bot, Loader2, Mic, User, Volume2 } from 'lucide-react'
import { useApp } from '../context/AppContext'

function renderInlineTokens(text = '') {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s)]+)/g
  const parts = text.split(tokenRegex)
  return parts.map((part, idx) => {
    if (!part) return null
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-500">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('http://') || part.startsWith('https://')) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-brand-600 underline break-all hover:text-brand-700"
        >
          {part}
        </a>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

function renderFormattedMessage(text = '', isUser = false) {
  if (isUser) {
    return text.split('\n').map((line, i) => (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {line}
      </p>
    ))
  }

  const lines = text.split('\n')
  return lines.map((rawLine, i) => {
    const line = rawLine.trim()
    if (!line) {
      return <div key={i} className="h-1.5" />
    }
    if (line.startsWith('### ')) {
      return (
        <h3
          key={i}
          className="mt-3 first:mt-0 border-b border-slate-100 pb-1 font-display text-sm font-bold text-brand-800"
        >
          {renderInlineTokens(line.slice(4))}
        </h3>
      )
    }
    if (line.startsWith('#### ')) {
      return (
        <h4
          key={i}
          className="mt-3 first:mt-0 rounded-lg bg-slate-50 px-2.5 py-1.5 font-display text-xs font-bold text-slate-900 border border-slate-200/80"
        >
          {renderInlineTokens(line.slice(5))}
        </h4>
      )
    }
    if (line.startsWith('- ') || line.startsWith('• ')) {
      return (
        <div key={i} className="mt-1 flex items-start gap-2 pl-1 text-xs leading-relaxed text-slate-700">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
          <div className="min-w-0 flex-1">{renderInlineTokens(line.slice(2))}</div>
        </div>
      )
    }
    return (
      <p key={i} className={`${i > 0 ? 'mt-1.5' : ''} text-[13px] leading-relaxed text-slate-800`}>
        {renderInlineTokens(line)}
      </p>
    )
  })
}

export default function ChatMessage({ msg }) {
  const { playMessageAudio, playingMessageId } = useApp()
  const isUser = msg.role === 'user'
  const isPlaying = playingMessageId === msg.id
  const isStructuredOverview = !isUser && (msg.message || '').includes('### ')

  return (
    <div className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-sm ${
          isUser
            ? 'bg-slate-900 text-white'
            : 'bg-gradient-to-br from-brand-600 to-indigo-500 text-white'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div
        className={`flex flex-col ${
          isUser ? 'max-w-[82%] items-end' : isStructuredOverview ? 'max-w-[94%] items-start' : 'max-w-[84%] items-start'
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
            isUser
              ? 'rounded-tr-sm bg-slate-900 text-white'
              : 'rounded-tl-sm border border-slate-200/80 bg-white text-slate-800 w-full'
          }`}
        >
          {renderFormattedMessage(msg.message, isUser)}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-2 px-1">
          {msg.input_mode === 'voice' && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-indigo-600">
              <Mic className="h-2.5 w-2.5" />
              Voice
            </span>
          )}

          {!isUser && typeof msg.id === 'number' && (
            <button
              type="button"
              onClick={() => playMessageAudio(msg.id, msg.message)}
              disabled={isPlaying}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 transition hover:bg-brand-50 hover:text-brand-700 disabled:opacity-70"
            >
              {isPlaying ? (
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
              ) : (
                <Volume2 className="h-2.5 w-2.5" />
              )}
              {isPlaying ? 'Playing...' : 'Listen'}
            </button>
          )}

          {!isUser && msg.agents_used?.length > 1 && (
            <div className="flex flex-wrap gap-1">
              {msg.agents_used.slice(0, 4).map((agent) => (
                <span
                  key={agent}
                  className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[9px] font-semibold text-brand-700"
                >
                  {agent.replace(' Agent', '')}
                </span>
              ))}
              {msg.agents_used.length > 4 && (
                <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[9px] font-semibold text-brand-700">
                  +{msg.agents_used.length - 4}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
