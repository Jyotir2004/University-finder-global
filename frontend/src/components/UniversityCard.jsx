import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  ExternalLink,
  GraduationCap,
  MapPin,
  Scale,
  ArrowUpRight,
} from 'lucide-react'
import { useApp } from '../context/AppContext'

function monogram(name = '') {
  return name
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'for', 'of'].includes(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'UF'
}

export default function UniversityCard({
  university,
  matchScore = null,
  tier = null,
  eligibilityStatus = null,
  estimatedTotal = null,
  compact = false,
}) {
  const { compareIds, toggleCompare } = useApp()
  const [imgError, setImgError] = useState(false)
  const isCompared = compareIds.includes(university.id)

  const tierColors = {
    reach: 'bg-amber-50 text-amber-700 border-amber-200',
    match: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    safer: 'bg-sky-50 text-sky-700 border-sky-200',
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card">
      {/* Image header */}
      <Link to={`/universities/${university.id}`} className={`relative block overflow-hidden bg-slate-100 ${compact ? 'h-36' : 'h-44'}`}>
        {university.image_url && !imgError ? (
          <img
            src={university.image_url}
            alt={university.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-brand-900 to-indigo-800 text-white">
            <span className="font-display text-3xl font-bold tracking-wider opacity-90">
              {monogram(university.name)}
            </span>
            <span className="mt-1 text-[11px] font-medium uppercase tracking-widest text-indigo-200">
              {university.country}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 backdrop-blur">
            <MapPin className="h-3 w-3 text-brand-600" />
            {university.country}
          </span>
          {tier && (
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                tierColors[tier.toLowerCase()] || 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {tier}
            </span>
          )}
        </div>

        {matchScore !== null && matchScore !== undefined && (
          <div className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
            {Math.round(matchScore)}% Match
          </div>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/universities/${university.id}`} className="group/title">
          <h3 className="font-display text-base font-bold leading-snug text-slate-900 transition group-hover/title:text-brand-600 line-clamp-2">
            {university.name}
          </h3>
        </Link>

        {(university.city || university.state_province) && (
          <p className="mt-0.5 text-xs text-slate-500">
            {university.city || university.state_province}
          </p>
        )}

        {university.description && !compact && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {university.description}
          </p>
        )}

        {/* Domain tags */}
        {university.academic_domains?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {university.academic_domains.slice(0, 3).map((domain) => (
              <span
                key={domain}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
              >
                <GraduationCap className="h-2.5 w-2.5 text-slate-400" />
                {domain}
              </span>
            ))}
          </div>
        )}

        {(eligibilityStatus || estimatedTotal) && (
          <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-2.5 text-[11px]">
            {eligibilityStatus && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Eligibility</span>
                <span className="font-semibold text-slate-800 truncate">{eligibilityStatus}</span>
              </div>
            )}
            {estimatedTotal && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Est. Cost / yr</span>
                <span className="font-semibold text-brand-700">{estimatedTotal}</span>
              </div>
            )}
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <Link
              to={`/universities/${university.id}`}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-600"
            >
              Details
              <ArrowUpRight className="h-3 w-3" />
            </Link>
            <Link
              to={`/map?focus=${university.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
              title="View on Map"
            >
              <MapPin className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={() => toggleCompare(university.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                isCompared
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
              title={isCompared ? 'Remove from comparison' : 'Add to comparison'}
            >
              {isCompared ? <Check className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
            </button>
          </div>

          {university.website && (
            <a
              href={university.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline"
              title="Official website"
            >
              Website
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
