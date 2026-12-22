import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckSquare, ClipboardCheck, Loader2, Square, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { deleteApplication, updateApplication } from '../services/api'

const STATUSES = [
  'shortlisted',
  'researching',
  'preparing_docs',
  'submitted',
  'admitted',
  'waitlisted',
  'rejected',
]

export default function Applications() {
  const { applications, refreshApplications, roadmap } = useApp()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    refreshApplications().finally(() => setLoading(false))
  }, [refreshApplications])

  const handleStatusChange = async (appId, status) => {
    await updateApplication(appId, { status })
    refreshApplications()
  }

  const handleToggleTask = async (app, idx) => {
    const next = (app.checklist || []).map((t, i) =>
      i === idx ? { ...t, done: !t.done } : t
    )
    await updateApplication(app.id, { checklist: next })
    refreshApplications()
  }

  const handleDelete = async (id) => {
    await deleteApplication(id)
    refreshApplications()
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <ClipboardCheck className="h-3.5 w-3.5" /> Application Workspace
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Application Tracker
          </h1>
          <p className="text-sm text-slate-500">
            Track status, deadlines, and document checklists for your shortlisted universities.
          </p>
        </div>
        <Link
          to="/explore"
          className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
        >
          Add Universities
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          Loading applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ClipboardCheck className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
            No applications tracked yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Open any university detail page and click <strong>Track Application</strong> to save
            it here with a document checklist.
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
          >
            Browse Universities
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/universities/${app.university_id}`}
                    className="font-display text-lg font-bold text-slate-900 hover:text-brand-600"
                  >
                    {app.university?.name || `University #${app.university_id}`}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {app.university?.country}
                    {app.program_name && ` · ${app.program_name}`}
                    {app.intake && ` · ${app.intake}`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold capitalize"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(app.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {app.checklist?.length > 0 && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {app.checklist.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleTask(app, idx)}
                      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                        item.done
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 line-through'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-300'
                      }`}
                    >
                      {item.done ? (
                        <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      ) : (
                        <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span>{item.task}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {roadmap.length > 0 && (
        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
          <h2 className="font-display text-lg font-bold text-slate-900">
            AI-Generated Preparation Timeline
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {roadmap.map((r, i) => (
              <div key={i} className="rounded-xl bg-slate-50 p-4 text-xs">
                <p className="font-bold text-brand-700">{r.timeline}</p>
                <p className="mt-1 font-display text-sm font-bold text-slate-900">{r.phase}</p>
                <ul className="mt-2 space-y-1 text-slate-600">
                  {(r.tasks || []).map((t, ti) => (
                    <li key={ti}>• {t}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
