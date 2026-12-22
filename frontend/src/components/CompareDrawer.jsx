import React from 'react'
import { Link } from 'react-router-dom'
import { Scale, X } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function CompareDrawer() {
  const { compareIds, clearCompare } = useApp()
  if (compareIds.length === 0) return null

  return (
    <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
      <div className="flex items-center gap-3 rounded-full border border-slate-800 bg-slate-900 px-4 py-2.5 text-white shadow-2xl">
        <Scale className="h-4 w-4 text-brand-300" />
        <span className="text-xs font-semibold">
          {compareIds.length} universit{compareIds.length === 1 ? 'y' : 'ies'} selected
        </span>
        <Link
          to="/compare"
          className="rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-brand-500"
        >
          Compare Now
        </Link>
        <button
          type="button"
          onClick={clearCompare}
          className="rounded-full p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          title="Clear selection"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
