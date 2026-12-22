import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Brain,
  Briefcase,
  Cpu,
  Globe2,
  Leaf,
  MapPin,
  Mic,
  Palette,
  Scale,
  Search,
  Sparkles,
  Stethoscope,
} from 'lucide-react'
import { getGlobalUniversities } from '../services/api'
import UniversityGrid from '../components/UniversityGrid'
import ChatWindow from '../components/ChatWindow'

const DOMAIN_CATEGORIES = [
  { name: 'Artificial Intelligence', icon: Brain, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { name: 'Computer Science', icon: Cpu, color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { name: 'Business Administration', icon: Briefcase, color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { name: 'Medicine', icon: Stethoscope, color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { name: 'Law', icon: Scale, color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { name: 'Design', icon: Palette, color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' },
  { name: 'Environmental Science', icon: Leaf, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { name: 'Engineering', icon: Globe2, color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
]

const POPULAR_DESTINATIONS = [
  { country: 'United States', flag: '🇺🇸', tag: 'Research & Tech' },
  { country: 'United Kingdom', flag: '🇬🇧', tag: 'Global Heritage' },
  { country: 'Germany', flag: '🇩🇪', tag: 'Low-Tuition Public' },
  { country: 'Canada', flag: '🇨🇦', tag: 'Post-Study Work' },
  { country: 'Australia', flag: '🇦🇺', tag: 'Top Global Campuses' },
  { country: 'Netherlands', flag: '🇳🇱', tag: 'English-Taught EU' },
  { country: 'Singapore', flag: '🇸🇬', tag: 'Asia Innovation Hub' },
  { country: 'Japan', flag: '🇯🇵', tag: 'Science & Robotics' },
  { country: 'France', flag: '🇫🇷', tag: 'Arts, Eng & Business' },
  { country: 'India', flag: '🇮🇳', tag: 'IITs & Research' },
]

export default function Home() {
  const navigate = useNavigate()
  const [universities, setUniversities] = useState([])
  const [loading, setLoading] = useState(true)
  const [warning, setWarning] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeCountry, setActiveCountry] = useState('')
  const [sources, setSources] = useState([])

  useEffect(() => {
    let mounted = true
    setLoading(true)
    getGlobalUniversities({ limit: 12, country: activeCountry || undefined })
      .then((res) => {
        if (!mounted) return
        setUniversities(res.items || [])
        setWarning(res.warning || null)
        setSources(res.sources || [])
      })
      .catch(() => {
        if (!mounted) return
        const apiUrl = import.meta.env.VITE_API_URL
        setWarning(
          apiUrl
            ? `Could not reach backend at ${apiUrl}. If using Render free tier, wait ~30s for it to wake up and check CORS_ORIGINS includes this site.`
            : 'Could not reach the backend server. Set VITE_API_URL on Vercel (or start FastAPI locally on port 8000).'
        )
      })
      .finally(() => mounted && setLoading(false))
    return () => {
      mounted = false
    }
  }, [activeCountry])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('q', searchTerm.trim())
    if (activeCountry) params.set('country', activeCountry)
    navigate(`/explore?${params.toString()}`)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero section — universities stay front and center, no forced registration */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-brand-900 to-indigo-900 px-6 py-10 text-white shadow-card sm:px-10 lg:py-12">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Multi-Agent LangGraph AI · Voice & Text Enabled
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Discover your future,{' '}
              <span className="bg-gradient-to-r from-indigo-200 to-sky-200 bg-clip-text text-transparent">
                worldwide.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-indigo-100/90 sm:text-base">
              Explore real universities across the globe right away. When you are ready, speak or
              chat with our 9-agent AI counselor for personalized matches, eligibility checks,
              scholarships, budgets, and interactive campus maps.
            </p>

            {/* Search bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-6 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search universities, cities, or countries..."
                  className="h-10 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
              >
                Explore Universities
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-indigo-200">
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 text-emerald-300" /> ElevenLabs Voice Chat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-sky-300" /> Interactive Maps
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-3.5 w-3.5 text-amber-300" /> Real Global API Data
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                How our 9-Agent AI Works
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                {[
                  ['1. Conversation', 'Text or voice chat'],
                  ['2. Discovery', 'Hipo + API Ninjas'],
                  ['3. Course Match', 'Degree & domain fit'],
                  ['4. Eligibility', 'Requirements check'],
                  ['5. Scholarships', 'Merit & gov awards'],
                  ['6. Budget', 'Tuition + living est.'],
                  ['7. Location', 'SerpApi & Maps'],
                  ['8. Planner', 'Intake roadmap'],
                ].map(([title, sub]) => (
                  <div
                    key={title}
                    className="rounded-xl border border-white/10 bg-slate-950/30 px-3 py-2"
                  >
                    <p className="font-semibold text-white">{title}</p>
                    <p className="text-[10px] text-indigo-200/80">{sub}</p>
                  </div>
                ))}
              </div>
              <Link
                to="/assistant"
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-bold text-slate-900 transition hover:bg-indigo-50"
              >
                Open Full-Screen AI Counselor
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Popular Study Destinations
            </h2>
            <p className="text-xs text-slate-500">
              Click any country to filter live global universities immediately
            </p>
          </div>
          {activeCountry && (
            <button
              type="button"
              onClick={() => setActiveCountry('')}
              className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-300"
            >
              Show All Countries
            </button>
          )}
        </div>
        <div className="mt-4 flex gap-2.5 overflow-x-auto pb-2 thin-scroll">
          {POPULAR_DESTINATIONS.map((dest) => {
            const active = activeCountry === dest.country
            return (
              <button
                key={dest.country}
                type="button"
                onClick={() => setActiveCountry(active ? '' : dest.country)}
                className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition ${
                  active
                    ? 'border-brand-500 bg-brand-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{dest.flag}</span>
                  <span className="text-xs font-bold whitespace-nowrap">{dest.country}</span>
                </div>
                <p className={`mt-0.5 text-[10px] ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                  {dest.tag}
                </p>
              </button>
            )
          })}
        </div>
      </section>

      {/* Main Split: Featured Global Universities + Live AI Admission Assistant */}
      <section className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {activeCountry ? `Universities in ${activeCountry}` : 'Featured Global Universities'}
              </h2>
              <p className="text-xs text-slate-500">
                {sources.length
                  ? `Verified records from ${sources.join(', ')}`
                  : 'Real university data retrieved dynamically'}
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
            >
              Browse All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {warning && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{warning}</span>
            </div>
          )}

          <UniversityGrid universities={universities} loading={loading} compact />
        </div>

        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-20 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                AI Admission Assistant
              </h2>
              <Link
                to="/assistant"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Expand
              </Link>
            </div>
            <ChatWindow compact />
          </div>
        </aside>
      </section>

      {/* Academic Domain Categories */}
      <section className="mt-14">
        <div className="mb-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Explore by Academic Domain
          </h2>
          <p className="text-xs text-slate-500">
            Discover universities across engineering, medicine, business, sciences, arts, and more
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DOMAIN_CATEGORIES.map(({ name, icon: Icon, color }) => (
            <Link
              key={name}
              to={`/explore?domain=${encodeURIComponent(name)}`}
              className={`flex items-center gap-3 rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-soft ${color}`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="text-xs font-bold">{name}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
