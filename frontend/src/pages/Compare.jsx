import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Loader2, Scale, Sparkles, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { compareUniversities } from '../services/api'

export default function Compare() {
  const { compareIds, toggleCompare, clearCompare, chatId } = useApp()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (compareIds.length < 2) {
      setData(null)
      return
    }
    setLoading(true)
    setError(null)
    compareUniversities(compareIds, chatId)
      .then(setData)
      .catch(() => setError('Failed to compare selected universities.'))
      .finally(() => setLoading(false))
  }, [compareIds, chatId])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Scale className="h-3.5 w-3.5" /> Side-by-Side Analysis
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            University Comparison
          </h1>
          <p className="text-sm text-slate-500">
            Compare up to 4 universities across programs, costs, scholarships, and AI match scores.
          </p>
        </div>
        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Clear All
          </button>
        )}
      </div>

      {compareIds.length < 2 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Scale className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
            Select at least 2 universities to compare
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Tap the scale icon on any university card to add it to your comparison list.
            Currently selected: {compareIds.length}.
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
          >
            Browse Universities
          </Link>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          Generating comparison...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : data?.items ? (
        <div className="space-y-6">
          {data.ai_summary && (
            <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-700">
                <Sparkles className="h-4 w-4" /> AI Advisor Summary
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">{data.ai_summary}</p>
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="w-44 px-4 py-4 text-left font-bold text-slate-500">Criteria</th>
                  {data.items.map((item) => (
                    <th key={item.university.id} className="min-w-[220px] px-4 py-4 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/universities/${item.university.id}`}
                            className="font-display text-sm font-bold text-slate-900 hover:text-brand-600"
                          >
                            {item.university.name}
                          </Link>
                          <p className="font-normal text-slate-500">{item.university.country}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.university.id)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Match Score</td>
                  {data.items.map((it) => (
                    <td key={it.university.id} className="px-4 py-3 font-bold text-emerald-700">
                      {it.match_score != null ? `${Math.round(it.match_score)}% (${it.tier || 'match'})` : 'Run AI match'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Eligibility</td>
                  {data.items.map((it) => (
                    <td key={it.university.id} className="px-4 py-3 text-slate-800">
                      {it.eligibility_status}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Est. Annual Tuition</td>
                  {data.items.map((it) => (
                    <td key={it.university.id} className="px-4 py-3 text-slate-800">
                      {it.estimated_annual_tuition}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Est. Living Cost</td>
                  {data.items.map((it) => (
                    <td key={it.university.id} className="px-4 py-3 text-slate-800">
                      {it.estimated_living_cost}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Academic Areas</td>
                  {data.items.map((it) => (
                    <td key={it.university.id} className="px-4 py-3 text-slate-700">
                      {(it.university.academic_domains || []).slice(0, 4).join(', ') || 'General'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Scholarships Cached</td>
                  {data.items.map((it) => (
                    <td key={it.university.id} className="px-4 py-3 text-slate-700">
                      {it.scholarships?.length
                        ? it.scholarships.map((s) => s.name).join('; ')
                        : 'Check official site'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Official Website</td>
                  {data.items.map((it) => (
                    <td key={it.university.id} className="px-4 py-3">
                      {it.university.website ? (
                        <a
                          href={it.university.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                        >
                          Visit <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  )
}
