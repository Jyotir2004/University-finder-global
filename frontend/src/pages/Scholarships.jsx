import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, ExternalLink, Loader2, Search, Sparkles } from 'lucide-react'
import { getScholarships } from '../services/api'

export default function Scholarships() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [country, setCountry] = useState('')

  const load = (search = '', c = '') => {
    setLoading(true)
    getScholarships({
      q: search || undefined,
      country: c || undefined,
      limit: 60,
    })
      .then(setItems)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    load(q, country)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600">
            <Award className="h-3.5 w-3.5" /> Funding Discovery
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            International Scholarships
          </h1>
          <p className="text-sm text-slate-500">
            Scholarship leads discovered by our Scholarship Agent. Always confirm exact deadlines on official portals.
          </p>
        </div>
        <Link
          to="/assistant"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
        >
          <Sparkles className="h-3.5 w-3.5" /> Find Scholarships via AI
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:grid-cols-12"
      >
        <div className="relative sm:col-span-6">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search scholarship name or eligibility..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm focus:border-brand-400 focus:bg-white focus:outline-none"
          />
        </div>
        <input
          type="text"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="Country (e.g. Germany, UK)"
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:col-span-4"
        />
        <button
          type="submit"
          className="h-10 rounded-xl bg-slate-900 text-xs font-bold text-white hover:bg-brand-600 sm:col-span-2"
        >
          Filter
        </button>
      </form>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          Loading scholarships...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Award className="mx-auto h-10 w-10 text-amber-500" />
          <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
            No scholarships discovered yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Ask our AI Counselor &ldquo;Find scholarships for my profile&rdquo; to invoke the
            Scholarship Agent and populate real scholarship programs here.
          </p>
          <Link
            to="/assistant"
            className="mt-5 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
          >
            Open AI Counselor
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((s) => (
            <div
              key={s.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base font-bold text-slate-900">{s.name}</h3>
                {s.scholarship_type && (
                  <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-700">
                    {s.scholarship_type}
                  </span>
                )}
              </div>
              {(s.university_name || s.country) && (
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {[s.university_name, s.country].filter(Boolean).join(' · ')}
                </p>
              )}
              {s.amount && (
                <p className="mt-2 text-sm font-bold text-emerald-700">{s.amount}</p>
              )}
              {s.eligibility && (
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{s.eligibility}</p>
              )}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[11px] text-slate-500">
                <span>Deadline: {s.deadline || 'Check official portal'}</span>
                {s.official_url && (
                  <a
                    href={s.official_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-brand-600 hover:underline"
                  >
                    Official Portal <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
