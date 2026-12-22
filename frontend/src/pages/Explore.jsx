import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, Filter, Globe2, Search, X } from 'lucide-react'
import { getGlobalUniversities, getUniversityMeta, searchUniversities } from '../services/api'
import UniversityGrid from '../components/UniversityGrid'

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [country, setCountry] = useState(searchParams.get('country') || '')
  const [domain, setDomain] = useState(searchParams.get('domain') || '')
  const [countries, setCountries] = useState([])
  const [domains, setDomains] = useState([])
  const [universities, setUniversities] = useState([])
  const [sources, setSources] = useState([])
  const [warning, setWarning] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getUniversityMeta()
      .then((meta) => {
        setCountries(meta.countries || [])
        setDomains(meta.domains || [])
      })
      .catch(() => {})
  }, [])

  const runSearch = async (qVal, cVal, dVal) => {
    setLoading(true)
    setWarning(null)
    try {
      const hasFilter = Boolean(qVal?.trim() || cVal || dVal)
      const data = hasFilter
        ? await searchUniversities({
            q: qVal?.trim() || undefined,
            country: cVal || undefined,
            domain: dVal || undefined,
            limit: 42,
            live: true,
          })
        : await getGlobalUniversities({ limit: 42 })
      setUniversities(data.items || [])
      setSources(data.sources || [])
      setWarning(data.warning || null)
    } catch {
      setWarning('Failed to load universities from the backend.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    runSearch(searchParams.get('q') || '', searchParams.get('country') || '', searchParams.get('domain') || '')
  }, [searchParams])

  const handleApply = (e) => {
    e.preventDefault()
    const next = new URLSearchParams()
    if (query.trim()) next.set('q', query.trim())
    if (country) next.set('country', country)
    if (domain) next.set('domain', domain)
    setSearchParams(next)
  }

  const handleReset = () => {
    setQuery('')
    setCountry('')
    setDomain('')
    setSearchParams({})
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Globe2 className="h-3.5 w-3.5" /> Global Discovery Directory
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Explore Universities Worldwide
          </h1>
          <p className="text-sm text-slate-500">
            Live lookup powered by Hipo University API & API Ninjas with SQLite caching.
          </p>
        </div>
        {sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {sources.map((s) => (
              <span
                key={s}
                className="rounded-full bg-slate-200/80 px-2.5 py-1 text-[10px] font-semibold text-slate-700"
              >
                Source: {s}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <form
        onSubmit={handleApply}
        className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft md:grid-cols-12"
      >
        <div className="relative md:col-span-5">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="University name, city, or keyword..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm focus:border-brand-400 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand-400 focus:bg-white focus:outline-none md:col-span-3"
        >
          <option value="">All Countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand-400 focus:bg-white focus:outline-none md:col-span-2"
        >
          <option value="">All Domains</option>
          {domains.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <div className="flex gap-2 md:col-span-2">
          <button
            type="submit"
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 text-xs font-bold text-white transition hover:bg-brand-700"
          >
            <Filter className="h-3.5 w-3.5" />
            Search
          </button>
          {(query || country || domain) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              title="Reset filters"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>

      {warning && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      <div className="mb-3 text-xs font-semibold text-slate-500">
        {loading ? 'Searching live APIs...' : `Showing ${universities.length} real universities`}
      </div>

      <UniversityGrid universities={universities} loading={loading} />
    </div>
  )
}
