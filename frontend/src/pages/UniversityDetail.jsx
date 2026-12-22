import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  BookmarkPlus,
  Check,
  ExternalLink,
  GraduationCap,
  Loader2,
  MapPin,
  Scale,
} from 'lucide-react'
import {
  createApplication,
  getUniversityDetail,
  getUniversityLocation,
} from '../services/api'
import { useApp } from '../context/AppContext'
import UniversityMap from '../components/UniversityMap'

export default function UniversityDetail() {
  const { id } = useParams()
  const { chatId, compareIds, toggleCompare, refreshApplications } = useApp()
  const [uni, setUni] = useState(null)
  const [location, setLocation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tracked, setTracked] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getUniversityDetail(id)
      .then((data) => {
        setUni(data)
        return getUniversityLocation({
          name: data.name,
          country: data.country,
          university_id: data.id,
        }).then(setLocation).catch(() => {})
      })
      .catch(() => setError('University not found.'))
      .finally(() => setLoading(false))
  }, [id])

  const handleTrack = async () => {
    if (!uni) return
    await createApplication({
      chat_id: chatId,
      university_id: uni.id,
      status: 'shortlisted',
    })
    setTracked(true)
    refreshApplications()
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
        Loading university profile...
      </div>
    )
  }

  if (error || !uni) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-slate-800">{error || 'University unavailable'}</p>
        <Link to="/explore" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Explore
        </Link>
      </div>
    )
  }

  const isCompared = compareIds.includes(uni.id)
  const lat = location?.latitude ?? uni.latitude
  const lng = location?.longitude ?? uni.longitude

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/explore"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Universities
      </Link>

      {/* Hero banner */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
        <div className="relative h-64 bg-gradient-to-br from-slate-900 via-brand-900 to-indigo-800">
          {uni.image_url && (
            <img
              src={uni.image_url}
              alt={uni.name}
              className="h-full w-full object-cover opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="text-white">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold backdrop-blur">
                <MapPin className="h-3.5 w-3.5 text-amber-300" />
                {uni.city ? `${uni.city}, ` : ''}{uni.country}
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold sm:text-4xl">{uni.name}</h1>
              <p className="mt-1 text-xs text-slate-300">
                Data source: {uni.data_source}
                {uni.last_verified_at && ` · Verified ${new Date(uni.last_verified_at).toLocaleDateString()}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleTrack}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                {tracked ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                {tracked ? 'Added to Tracker' : 'Track Application'}
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(uni.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  isCompared ? 'bg-brand-500 text-white' : 'bg-white/90 text-slate-900 hover:bg-white'
                }`}
              >
                <Scale className="h-3.5 w-3.5" />
                {isCompared ? 'Selected to Compare' : 'Compare'}
              </button>
              {uni.website && (
                <a
                  href={uni.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900/90 px-4 py-2 text-xs font-bold text-white hover:bg-slate-900"
                >
                  Official Site <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-8 p-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Overview</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {uni.description ||
                  `Official institution listed in ${uni.country}. Visit the official university website (${uni.website || uni.domain || 'linked above'}) for verified admissions guidelines, tuition fees, and academic catalogs.`}
              </p>
            </div>

            {uni.academic_domains?.length > 0 && (
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">Key Academic Areas</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {uni.academic_domains.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
                    >
                      <GraduationCap className="h-3.5 w-3.5" />
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Courses */}
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Matched Programs ({uni.courses?.length || 0})
              </h3>
              {uni.courses?.length ? (
                <div className="mt-3 space-y-2.5">
                  {uni.courses.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{c.course_name}</span>
                        {c.degree_level && (
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200">
                            {c.degree_level}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-4 text-slate-600">
                        {c.duration && <span>Duration: {c.duration}</span>}
                        {c.tuition_fee && (
                          <span>
                            Tuition: ${Number(c.tuition_fee).toLocaleString()}/yr{' '}
                            <span className="text-amber-700 font-semibold">
                              ({c.is_fee_estimated ? 'Estimate' : 'Verified'})
                            </span>
                          </span>
                        )}
                      </div>
                      {c.eligibility_summary && (
                        <p className="mt-1 text-slate-500">{c.eligibility_summary}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
                  No courses cached yet for this institution. Ask the{' '}
                  <Link to="/assistant" className="font-semibold text-brand-600 hover:underline">
                    AI Counselor
                  </Link>{' '}
                  to match programs for your domain!
                </p>
              )}
            </div>

            {/* Scholarships */}
            <div>
              <h3 className="flex items-center gap-1.5 font-display text-lg font-bold text-slate-900">
                <Award className="h-5 w-5 text-amber-500" />
                Scholarships ({uni.scholarships?.length || 0})
              </h3>
              {uni.scholarships?.length ? (
                <div className="mt-3 space-y-2.5">
                  {uni.scholarships.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900">{s.name}</span>
                        {s.amount && <span className="font-semibold text-amber-800">{s.amount}</span>}
                      </div>
                      {s.eligibility && <p className="mt-1 text-slate-600">{s.eligibility}</p>}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        {s.deadline && <span>Deadline: {s.deadline}</span>}
                        {s.official_url && (
                          <a
                            href={s.official_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                          >
                            Official Portal <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  No scholarships cached yet. Ask the AI Assistant about scholarships in {uni.country}.
                </p>
              )}
            </div>
          </div>

          {/* Right column: Location & Map */}
          <div className="space-y-4 lg:col-span-5">
            <h3 className="font-display text-lg font-bold text-slate-900">Campus Location</h3>
            {lat != null && lng != null ? (
              <>
                <UniversityMap
                  markers={[
                    {
                      id: uni.id,
                      name: uni.name,
                      country: uni.country,
                      address: location?.address || uni.address,
                      latitude: lat,
                      longitude: lng,
                      google_maps_url: location?.google_maps_url || uni.google_maps_url,
                    },
                  ]}
                  center={[lat, lng]}
                  zoom={13}
                  height="320px"
                />
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-900">{location?.address || uni.address || uni.name}</p>
                  <p>
                    Coords: {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Location source: {location?.data_source || 'cached'}
                  </p>
                  {location?.warning && (
                    <p className="text-[11px] text-amber-700">{location.warning}</p>
                  )}
                  {(location?.google_maps_url || uni.google_maps_url) && (
                    <a
                      href={location?.google_maps_url || uni.google_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 pt-1 font-bold text-brand-600 hover:underline"
                    >
                      Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                Coordinates unavailable right now. Configure <code>SERPAPI_API_KEY</code> in{' '}
                <code>backend/.env</code> for Google Maps location lookup.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
