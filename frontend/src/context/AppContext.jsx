import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  clearChatHistory,
  getApplications,
  getHealth,
  sendChatMessage,
  startChat,
  textToSpeech,
} from '../services/api'

const AppContext = createContext(null)

const CHAT_KEY = 'ufg_chat_id'
const COMPARE_KEY = 'ufg_compare_ids'
const VOICE_KEY = 'ufg_voice_enabled'

export function AppProvider({ children }) {
  const [chatId, setChatId] = useState(() => localStorage.getItem(CHAT_KEY) || null)
  const [messages, setMessages] = useState([])
  const [profile, setProfile] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [roadmap, setRoadmap] = useState([])
  const [lastAgents, setLastAgents] = useState(['Conversation Agent'])
  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState(null)
  const [chatWarning, setChatWarning] = useState(null)
  const [health, setHealth] = useState(null)
  const [applications, setApplications] = useState([])

  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    const saved = localStorage.getItem(VOICE_KEY)
    return saved === null ? true : saved === 'true'
  })
  const [audioUrls, setAudioUrls] = useState({})
  const [playingMessageId, setPlayingMessageId] = useState(null)

  const [compareIds, setCompareIds] = useState(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(VOICE_KEY, String(voiceEnabled))
  }, [voiceEnabled])

  useEffect(() => {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds))
  }, [compareIds])

  const initSession = useCallback(async (existingId = null) => {
    try {
      const data = await startChat(existingId)
      setChatId(data.chat_id)
      localStorage.setItem(CHAT_KEY, data.chat_id)
      setMessages(data.messages || [])
      setProfile(data.profile || null)
      return data
    } catch (err) {
      // If stored chatId is missing on backend (e.g. fresh DB), create a new one
      if (existingId) {
        localStorage.removeItem(CHAT_KEY)
        return initSession(null)
      }
      const apiUrl = import.meta.env.VITE_API_URL
      setChatError(
        apiUrl
          ? `Unable to reach backend at ${apiUrl}. Wait ~30s if Render is waking up, and verify CORS_ORIGINS on Render includes this Vercel URL.`
          : 'Unable to reach the backend server. Set VITE_API_URL on Vercel (or start FastAPI locally on port 8000).'
      )
      return null
    }
  }, [])

  const refreshApplications = useCallback(async (cid = chatId) => {
    try {
      const data = await getApplications(cid ? { chat_id: cid } : {})
      setApplications(data || [])
    } catch {
      // silent
    }
  }, [chatId])

  useEffect(() => {
    getHealth().then(setHealth).catch(() => setHealth(null))
    const stored = localStorage.getItem(CHAT_KEY)
    initSession(stored).then((data) => {
      if (data?.chat_id) {
        refreshApplications(data.chat_id)
      }
    })
  }, [initSession]) // eslint-disable-line react-hooks/exhaustive-deps

  const playMessageAudio = useCallback(
    async (msgId, text) => {
      try {
        setPlayingMessageId(msgId)
        let url = audioUrls[msgId]
        if (!url) {
          url = await textToSpeech(text)
          setAudioUrls((prev) => ({ ...prev, [msgId]: url }))
        }
        const audio = new Audio(url)
        audio.onended = () => setPlayingMessageId(null)
        audio.onerror = () => setPlayingMessageId(null)
        await audio.play()
      } catch (err) {
        setPlayingMessageId(null)
        const detail = err?.response?.data?.detail || 'ElevenLabs TTS playback unavailable.'
        setChatWarning(detail)
      }
    },
    [audioUrls]
  )

  const sendMessage = useCallback(
    async (text, inputMode = 'text') => {
      const clean = (text || '').trim()
      if (!clean) return null
      setChatError(null)
      setChatWarning(null)
      setChatLoading(true)

      let activeId = chatId
      if (!activeId) {
        const started = await initSession(null)
        activeId = started?.chat_id
      }
      if (!activeId) {
        setChatLoading(false)
        return null
      }

      // Optimistic user bubble
      const tempId = `temp-${Date.now()}`
      setMessages((prev) => [
        ...prev,
        { id: tempId, role: 'user', message: clean, input_mode: inputMode, created_at: new Date().toISOString() },
      ])

      try {
        const res = await sendChatMessage(activeId, clean, inputMode)
        setMessages(res.messages || [])
        setProfile(res.profile || null)
        if (res.recommendations?.length) {
          setRecommendations(res.recommendations)
        }
        if (res.application_roadmap?.length) {
          setRoadmap(res.application_roadmap)
        }
        setLastAgents(res.agents_used || ['Conversation Agent'])
        if (res.warning) setChatWarning(res.warning)

        // Auto-play TTS when voice mode was used or voice response is enabled during voice chat
        if (voiceEnabled && inputMode === 'voice' && res.reply) {
          const latestAssistant = [...(res.messages || [])].reverse().find((m) => m.role === 'assistant')
          if (latestAssistant) {
            playMessageAudio(latestAssistant.id, res.reply)
          }
        }
        return res
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId))
        let detail = err?.response?.data?.detail
        if (!detail) {
          if (err?.code === 'ECONNABORTED') {
            detail = 'The AI agents took too long to respond. Please try again.'
          } else if (err?.message) {
            detail = `Connection error: ${err.message}. Ensure backend is running on port 8000.`
          } else {
            detail = 'Failed to get response from AI assistant.'
          }
        }
        setChatError(detail)
        return null
      } finally {
        setChatLoading(false)
      }
    },
    [chatId, initSession, voiceEnabled, playMessageAudio]
  )

  const resetChat = useCallback(async () => {
    try {
      if (chatId) await clearChatHistory(chatId)
    } catch {
      // ignore if already gone
    }
    localStorage.removeItem(CHAT_KEY)
    setRecommendations([])
    setRoadmap([])
    setAudioUrls({})
    setChatWarning(null)
    setChatError(null)
    await initSession(null)
  }, [chatId, initSession])

  const toggleCompare = useCallback((universityId) => {
    setCompareIds((prev) => {
      if (prev.includes(universityId)) return prev.filter((id) => id !== universityId)
      if (prev.length >= 4) return [...prev.slice(1), universityId]
      return [...prev, universityId]
    })
  }, [])

  const clearCompare = useCallback(() => setCompareIds([]), [])

  return (
    <AppContext.Provider
      value={{
        chatId,
        messages,
        profile,
        setProfile,
        recommendations,
        setRecommendations,
        roadmap,
        setRoadmap,
        lastAgents,
        chatLoading,
        chatError,
        setChatError,
        chatWarning,
        setChatWarning,
        health,
        voiceEnabled,
        setVoiceEnabled,
        playingMessageId,
        playMessageAudio,
        sendMessage,
        resetChat,
        initSession,
        compareIds,
        toggleCompare,
        clearCompare,
        applications,
        refreshApplications,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
