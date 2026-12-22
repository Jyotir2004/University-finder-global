import React, { useRef, useState } from 'react'
import { Loader2, Mic, Square } from 'lucide-react'
import { speechToText } from '../services/api'

export default function VoiceRecorder({ onTranscribed, onError, disabled = false }) {
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [duration, setDuration] = useState(0)
  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)

  const cleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setDuration(0)
  }

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        onError?.('Microphone access is not supported in this browser.')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : ''
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      recorderRef.current = recorder

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' })
        cleanup()
        if (blob.size < 100) {
          onError?.('Recording was too short. Please try speaking again.')
          return
        }
        setTranscribing(true)
        try {
          const ext = (mimeType || 'audio/webm').includes('ogg') ? 'ogg' : 'webm'
          const res = await speechToText(blob, `student-voice.${ext}`)
          if (res?.text) {
            onTranscribed?.(res.text)
          } else {
            onError?.('No speech detected in the recording.')
          }
        } catch (err) {
          const detail = err?.response?.data?.detail || 'ElevenLabs Speech-to-Text failed.'
          onError?.(detail)
        } finally {
          setTranscribing(false)
        }
      }

      recorder.start()
      setRecording(true)
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000)
    } catch (err) {
      cleanup()
      setRecording(false)
      onError?.('Microphone permission denied or unavailable.')
    }
  }

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
    setRecording(false)
  }

  const handleToggle = () => {
    if (transcribing || disabled) return
    if (recording) stopRecording()
    else startRecording()
  }

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="flex items-center gap-1.5">
      {recording && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          {formatTime(duration)}
        </span>
      )}
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled || transcribing}
        title={recording ? 'Stop recording' : 'Speak with AI counselor (ElevenLabs Scribe)'}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl transition ${
          recording
            ? 'recording-pulse bg-red-500 text-white shadow-sm hover:bg-red-600'
            : transcribing
            ? 'bg-brand-100 text-brand-600 cursor-wait'
            : 'bg-slate-100 text-slate-700 hover:bg-brand-50 hover:text-brand-700'
        } disabled:opacity-50`}
      >
        {transcribing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : recording ? (
          <Square className="h-4 w-4 fill-current" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </button>
    </div>
  )
}
