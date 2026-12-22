import React from 'react'
import { Loader2, SearchX } from 'lucide-react'
import UniversityCard from './UniversityCard'

export default function UniversityGrid({
  universities = [],
  loading = false,
  emptyMessage = 'No universities found. Try adjusting your filters or ask the AI Counselor.',
  compact = false,
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="h-44 animate-pulse bg-slate-200" />
            <div className="space-y-3 p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
              <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
        <div className="col-span-full flex items-center justify-center gap-2 py-2 text-xs font-medium text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
          Loading real university data from global APIs...
        </div>
      </div>
    )
  }

  if (!universities.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <SearchX className="h-10 w-10 text-slate-400" />
        <p className="mt-3 max-w-md text-sm font-medium text-slate-600">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${compact ? 'lg:grid-cols-2' : 'lg:grid-cols-3'}`}>
      {universities.map((u) => (
        <UniversityCard key={u.id} university={u} compact={compact} />
      ))}
    </div>
  )
}
