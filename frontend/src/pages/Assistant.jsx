import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Loader2, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { generateRecommendations } from '../services/api'
import ChatWindow from '../components/ChatWindow'
import ProfileProgressBar from '../components/ProfileProgressBar'
import UniversityCard from '../components/UniversityCard'

export default function Assistant() {
  const {
    chatId,
    profile,
    recommendations,
    setRecommendations,
    setRoadmap,
    lastAgents,
    health,
  } = useApp()
  const [generating, setGenerating] = useState(false)

  const handleGenerateNow = async () => {
    if (!chatId || generating) return
    setGenerating(true)
    try {
      const res = await generateRecommendations(chatId, 6)
      if (res.recommendations?.length) setRecommendations(res.recommendations)
      if (res.application_roadmap?.length) setRoadmap(res.application_roadmap)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Global University AI Counselor
          </h1>
          <p className="text-xs text-slate-500">
            Speak or type naturally — both modes share the same persistent LangGraph conversation state.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {health?.integrations && (
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-semibold">
              <span
                className={`rounded-full px-2 py-0.5 ${
                  health.integrations.groq_llm
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                Groq {health.integrations.groq_llm ? 'ON' : 'OFF'}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 ${
                  health.integrations.elevenlabs_voice
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                ElevenLabs {health.integrations.elevenlabs_voice ? 'ON' : 'OFF'}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 ${
                  health.integrations.serpapi_google_maps
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                SerpApi {health.integrations.serpapi_google_maps ? 'ON' : 'Nominatim fallback'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerateNow}
            disabled={generating || !chatId}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Run Multi-Agent Discovery
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ChatWindow showQuickPrompts />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <ProfileProgressBar profile={profile} />

          {/* Active LangGraph agents trace */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <h4 className="font-display text-sm font-bold text-slate-900">
              Last Executed Agents
            </h4>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lastAgents.map((agent) => (
                <span
                  key={agent}
                  className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700"
                >
                  {agent}
                </span>
              ))}
            </div>
          </div>

          {/* Live matched universities preview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-slate-900">
                Matched Universities ({recommendations.length})
              </h4>
              {recommendations.length > 0 && (
                <Link
                  to="/recommendations"
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
                >
                  Full Report <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>

            {recommendations.length > 0 ? (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 thin-scroll">
                {recommendations.slice(0, 3).map((rec) =>
                  rec.university ? (
                    <UniversityCard
                      key={rec.id}
                      university={rec.university}
                      matchScore={rec.match_score}
                      tier={rec.tier}
                      eligibilityStatus={rec.eligibility_status}
                      estimatedTotal={rec.estimated_total_cost}
                      compact
                    />
                  ) : null
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                Answer a few questions in chat (degree, academic domain, and preferred countries)
                or click <strong>Run Multi-Agent Discovery</strong> to generate personalized matches.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
