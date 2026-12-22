import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  MousePointerClick,
  Search,
  Star,
} from 'lucide-react'
import {
  getGlobalUniversities,
  getNearbyPlaces,
  getUniversitiesInArea,
  getUniversityLocation,
} from '../services/api'
import { useApp } from '../context/AppContext'
import UniversityMap from '../components/UniversityMap'

const AREA_SCALES = [
  { label: 'City', zoom: 12, radius: 10000 },
  { label: 'Metro', zoom: 11, radius: 22000 },
  { label: 'Region', zoom: 9, radius: 60000 },
]

export default function MapPage() {
  const [searchParams] = useSearchParams()
  const focusId = searchParams.get('focus')
  const { recommendations } = useApp()

  const [savedUnis, setSavedUnis] = useState([])
  const [areaUnis, setAreaUnis] = useState([])
  const [areaLabel, setAreaLabel] = useState(null)
  const [clickedPoint, setClickedPoint] = useState(null)
  const [activeTab, setActiveTab] = useState('area')
  const [areaScale, setAreaScale] = useState(AREA_SCALES[0])

  const [markers, setMarkers] = useState([])
  const [fitPoints, setFitPoints] = useState(null)
  const [selected, setSelected] = useState(null)
  const [center, setCenter] = useState([25, 10])
  const [zoom, setZoom] = useState(2)
  const [locLoading, setLocLoading] = useState(false)
  const [warning, setWarning] = useState(null)

  const [nearbyCategory, setNearbyCategory] = useState('student accommodation')
  const [nearby, setNearby] = useState([])
  const [nearbyMsg, setNearbyMsg] = useState(null)
  const [nearbyLoading, setNearbyLoading] = useState(false)

  useEffect(() => {
    const recUnis = recommendations.map((r) => r.university).filter(Boolean)
    getGlobalUniversities({ limit: 24 })
      .then((res) => {
        const mergedMap = new Map()
        recUnis.forEach((u) => mergedMap.set(u.id, u))
        ;(res.items || []).forEach((u) => {
          if (!mergedMap.has(u.id)) mergedMap.set(u.id, u)
        })
        const list = Array.from(mergedMap.values())
        setSavedUnis(list)
        const withCoords = list.filter(
          (u) => typeof u.latitude === 'number' && typeof u.longitude === 'number'
        )
        setMarkers(withCoords)
        if (!areaUnis.length) {
          setActiveTab('saved')
        }

        if (focusId) {
          const target = list.find((u) => String(u.id) === String(focusId))
          if (target) handleSelectSavedUniversity(target)
        }
      })
      .catch(() => setWarning('Unable to load university list.'))
  }, [focusId, recommendations]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchAreaUniversities = async (lat, lng, scale = areaScale) => {
    setWarning(null)
    setNearby([])
    setNearbyMsg(null)
    setSelected(null)
    setClickedPoint({ lat, lng, label: 'Searching area...' })
    setLocLoading(true)
    setActiveTab('area')
    setFitPoints(null)
    setCenter([lat, lng])
    setZoom(scale.zoom)

    try {
      const res = await getUniversitiesInArea({
        lat,
        lng,
        zoom: scale.zoom,
        limit: 20,
      })
      const label = res.area_label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`
      setAreaLabel(label)
      setClickedPoint({ lat, lng, label })
      const found = (res.universities || []).map((u) => ({
        ...u,
        isAreaResult: true,
      }))
      setAreaUnis(found)
      setMarkers(found)
      if (found.length >= 2) {
        setFitPoints(found)
      } else if (found.length === 1) {
        setCenter([found[0].latitude, found[0].longitude])
        setZoom(13)
      }
      if (res.warning) setWarning(res.warning)
    } catch {
      setWarning('Failed to search universities in the clicked area.')
    } finally {
      setLocLoading(false)
    }
  }

  const handleMapClick = (lat, lng) => {
    fetchAreaUniversities(lat, lng, areaScale)
  }

  const handleScaleChange = (scale) => {
    setAreaScale(scale)
    if (clickedPoint) {
      fetchAreaUniversities(clickedPoint.lat, clickedPoint.lng, scale)
    }
  }

  const handleSelectAreaUniversity = (uni) => {
    setSelected(uni)
    setNearby([])
    setNearbyMsg(null)
    setFitPoints(null)
    setCenter([uni.latitude, uni.longitude])
    setZoom(14)
  }

  const handleSelectSavedUniversity = async (uni) => {
    setSelected(uni)
    setNearby([])
    setNearbyMsg(null)
    setWarning(null)
    setFitPoints(null)
    setLocLoading(true)
    try {
      const loc = await getUniversityLocation({
        name: uni.name,
        country: uni.country,
        university_id: uni.id,
      })
      if (loc.warning) setWarning(loc.warning)
      if (loc.latitude != null && loc.longitude != null) {
        const marker = {
          id: uni.id,
          name: uni.name,
          country: uni.country,
          city: uni.city,
          address: loc.address,
          latitude: loc.latitude,
          longitude: loc.longitude,
          google_maps_url: loc.google_maps_url,
          website: uni.website,
          image_url: uni.image_url,
          rating: loc.rating,
          reviews: loc.reviews,
          data_source: loc.data_source,
        }
        setMarkers((prev) => {
          const filtered = prev.filter((m) => m.id !== uni.id)
          return [...filtered, marker]
        })
        setSelected(marker)
        setCenter([loc.latitude, loc.longitude])
        setZoom(13)
      }
    } catch {
      setWarning('Location lookup failed.')
    } finally {
      setLocLoading(false)
    }
  }

  const handleNearbySearch = async () => {
    if (!selected) return
    setNearbyLoading(true)
    setNearbyMsg(null)
    try {
      const res = await getNearbyPlaces({
        name: selected.name,
        category: nearbyCategory,
        latitude: selected.latitude,
        longitude: selected.longitude,
      })
      setNearby(res.places || [])
      if (res.warning) setNearbyMsg(res.warning)
    } catch {
      setNearbyMsg('Nearby places search failed.')
    } finally {
      setNearbyLoading(false)
    }
  }

  const handleResetGlobal = () => {
    setClickedPoint(null)
    setAreaLabel(null)
    setAreaUnis([])
    setSelected(null)
    setFitPoints(null)
    setWarning(null)
    setActiveTab('saved')
    setMarkers(savedUnis.filter((u) => typeof u.latitude === 'number' && typeof u.longitude === 'number'))
    setCenter([25, 10])
    setZoom(2)
  }

  const handleSwitchTab = (tab) => {
    setActiveTab(tab)
    if (tab === 'area') {
      setMarkers(areaUnis)
      if (areaUnis.length >= 2) setFitPoints(areaUnis)
    } else {
      setFitPoints(null)
      setMarkers(savedUnis.filter((u) => typeof u.latitude === 'number' && typeof u.longitude === 'number'))
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <MapPin className="h-3.5 w-3.5" /> Interactive Location Intelligence
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Interactive Global Campus Map
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <MousePointerClick className="h-4 w-4 text-brand-600 shrink-0" />
            Click <strong>anywhere on the map</strong> to discover real universities in that area on the map and in the sidebar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {AREA_SCALES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => handleScaleChange(s)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  areaScale.label === s.label
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          {clickedPoint && (
            <button
              type="button"
              onClick={handleResetGlobal}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset View
            </button>
          )}
        </div>
      </div>

      {warning && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleSwitchTab('area')}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  activeTab === 'area'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                In Area ({areaUnis.length})
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('saved')}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  activeTab === 'saved'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Global / Saved ({savedUnis.length})
              </button>
            </div>

            {activeTab === 'area' ? (
              <div>
                {areaLabel && (
                  <div className="mb-2.5 flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-[11px] font-semibold text-brand-800">
                    <Crosshair className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <span className="truncate">{areaLabel}</span>
                  </div>
                )}

                {locLoading ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-xs text-slate-500">
                    <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
                    Searching Google Maps for universities here...
                  </div>
                ) : areaUnis.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-xs text-slate-500">
                    <MousePointerClick className="mx-auto mb-2 h-8 w-8 text-brand-400" />
                    <p className="font-semibold text-slate-700">Click any place on the map</p>
                    <p className="mt-1">
                      Universities in that city or region will appear here and as pins on the map.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1 thin-scroll">
                    {areaUnis.map((u, idx) => {
                      const isSel = selected?.name === u.name && selected?.latitude === u.latitude
                      return (
                        <div
                          key={u.id || u.place_id || idx}
                          onClick={() => handleSelectAreaUniversity(u)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && handleSelectAreaUniversity(u)}
                          className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                            isSel
                              ? 'border-emerald-500 bg-emerald-50/70'
                              : 'border-slate-100 bg-slate-50 hover:border-brand-300 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold leading-snug text-slate-900">{u.name}</p>
                            {u.rating && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                                <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-500" />
                                {u.rating}
                              </span>
                            )}
                          </div>
                          {u.address && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{u.address}</p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                            {u.id && (
                              <Link
                                to={`/universities/${u.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="text-brand-600 hover:underline"
                              >
                                Details
                              </Link>
                            )}
                            {u.website && (
                              <a
                                href={u.website}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-indigo-600 hover:underline"
                              >
                                Website
                              </a>
                            )}
                            {u.google_maps_url && (
                              <a
                                href={u.google_maps_url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-0.5 text-emerald-700 hover:underline"
                              >
                                Maps <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="max-h-[500px] space-y-1.5 overflow-y-auto pr-1 thin-scroll">
                {savedUnis.map((u) => {
                  const isSel = selected?.id === u.id
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleSelectSavedUniversity(u)}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                        isSel
                          ? 'border-brand-500 bg-brand-50'
                          : 'border-slate-100 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <p className="truncate text-xs font-bold text-slate-900">{u.name}</p>
                      <p className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{u.country}</span>
                        {typeof u.latitude === 'number' && (
                          <span className="font-semibold text-emerald-600">Pinned</span>
                        )}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="relative">
            {locLoading && (
              <div className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-brand-700 shadow">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Finding universities in this area...
              </div>
            )}
            <div className="absolute left-14 top-3 z-10 hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
              <MousePointerClick className="h-3 w-3 text-amber-300" />
              Click anywhere on map to search nearby universities
            </div>
            <UniversityMap
              markers={markers}
              center={center}
              zoom={zoom}
              height="520px"
              clickedPoint={clickedPoint}
              radiusMeters={areaScale.radius}
              selectedId={selected?.id ?? selected?.place_id ?? null}
              fitPoints={fitPoints}
              onMapClick={handleMapClick}
              onMarkerClick={(m) => {
                setSelected(m)
                setNearby([])
                setNearbyMsg(null)
              }}
            />
          </div>

          {selected && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {selected.name}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {selected.address || selected.country}
                  </p>
                  {selected.rating && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      {selected.rating}
                      {selected.reviews ? ` (${selected.reviews.toLocaleString()} reviews)` : ''}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.id && (
                    <Link
                      to={`/universities/${selected.id}`}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-brand-300"
                    >
                      View Details
                    </Link>
                  )}
                  {selected.website && (
                    <a
                      href={selected.website}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100"
                    >
                      Website
                    </a>
                  )}
                  {selected.google_maps_url && (
                    <a
                      href={selected.google_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-600"
                    >
                      Open Google Maps <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={nearbyCategory}
                    onChange={(e) => setNearbyCategory(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium"
                  >
                    <option value="student accommodation">Student Accommodation</option>
                    <option value="libraries">Libraries</option>
                    <option value="cafes">Cafes & Study Spots</option>
                    <option value="public transit station">Transit Stations</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleNearbySearch}
                    disabled={nearbyLoading}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {nearbyLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                    Find Nearby
                  </button>
                </div>
                {nearbyMsg && (
                  <p className="mt-2 text-xs text-amber-700">{nearbyMsg}</p>
                )}
                {nearby.length > 0 && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {nearby.map((p, i) => (
                      <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs">
                        <p className="font-bold text-slate-900">{p.title}</p>
                        {p.address && <p className="text-[11px] text-slate-500">{p.address}</p>}
                        {p.rating && <p className="text-[11px] text-amber-700">★ {p.rating}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
