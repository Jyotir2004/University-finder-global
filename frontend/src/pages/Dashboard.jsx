import React from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardCheck,
  MessageSquareText,
  Scale,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import ProfileProgressBar from '../components/ProfileProgressBar'

export default function Dashboard() {
  const { profile, messages, recommendations, applications, compareIds, health } = useApp()

  const stats = [
    { label: 'Profile Complete', value: `${profile?.completion_percent || 0}%`, icon: MessageSquareText, to: '/assistant', color: 'text-brand-600 bg-brand-50' },
    { label: 'Matched Universities', value: recommendations.length, icon: Sparkles, to: '/recommendations', color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Tracked Applications', value: applications.length, icon: ClipboardCheck, to: '/applications', color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Compare Queue', value: compareIds.length, icon: Scale, to: '/compare', color: 'text-amber-600 bg-amber-50' },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-slate-900">
          {profile?.full_name ? `Welcome back, ${profile.full_name}` : 'Student Dashboard'}
        </h1>
        <p className="text-sm text-slate-500">
          Your persistent profile, conversation progress, shortlisted matches, and application status.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, to, color }) => (
          <Link
            key={label}
            to={to}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft transition hover:border-brand-300"
          >
            <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-4 w-4" />
            </div>
            <p className="mt-3 font-display text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-xs font-medium text-slate-500">{label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProfileProgressBar profile={profile} />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <h3 className="font-display text-sm font-bold text-slate-900">Service Health</h3>
            <div className="mt-3 space-y-2 text-xs">
              {[
                ['Groq LLM (LangGraph)', health?.integrations?.groq_llm],
                ['ElevenLabs Voice AI', health?.integrations?.elevenlabs_voice],
                ['SerpApi Google Maps', health?.integrations?.serpapi_google_maps],
                ['API Ninjas Universities', health?.integrations?.api_ninjas_universities],
                ['Hipo University API', health?.integrations?.hipo_universities],
              ].map(([name, ok]) => (
                <div key={name} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-700">{name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {ok ? 'Connected' : 'Fallback / Unset'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Conversation ({messages.length} messages)
              </h3>
              <Link
                to="/assistant"
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
              >
                Continue <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              All text and voice messages persist in SQLite and restore automatically on reload.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
