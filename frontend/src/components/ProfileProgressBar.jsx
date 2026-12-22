import React from 'react'
import { CheckCircle2, Circle } from 'lucide-react'

const FIELD_LABELS = [
  ['full_name', 'Name'],
  ['current_country', 'Origin'],
  ['qualification', 'Qualification'],
  ['cgpa', 'CGPA / %'],
  ['desired_degree', 'Degree'],
  ['academic_domain', 'Domain'],
  ['specialization', 'Specialization'],
  ['preferred_countries', 'Countries'],
  ['budget', 'Annual Budget'],
  ['language_test', 'Exam Scores'],
  ['scholarship_required', 'Scholarship'],
  ['intake', 'Intake'],
]

export default function ProfileProgressBar({ profile }) {
  if (!profile) return null
  const pct = profile.completion_percent || 0

  const getValue = (key) => {
    const val = profile[key]
    if (Array.isArray(val)) return val.length ? val.join(', ') : null
    if (val === null || val === undefined || val === '') return null
    if (key === 'budget') return `$${Number(val).toLocaleString()}/yr`
    return String(val)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="font-display text-sm font-bold text-slate-900">Student Profile</h4>
          <p className="text-[11px] text-slate-500">Auto-updated as you chat or speak</p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
          {pct}%
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-indigo-500 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {FIELD_LABELS.map(([key, label]) => {
          const val = getValue(key)
          return (
            <div
              key={key}
              className="flex items-start gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]"
            >
              {val ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
              ) : (
                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300" />
              )}
              <div className="min-w-0">
                <span className="font-semibold text-slate-500">{label}: </span>
                <span className={val ? 'font-medium text-slate-900' : 'text-slate-400'}>
                  {val || 'Not provided'}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
