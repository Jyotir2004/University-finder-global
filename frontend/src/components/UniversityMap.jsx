import React, { useEffect } from 'react'
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import L from 'leaflet'
import { ExternalLink, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const areaIcon = L.divIcon({
  className: 'ufg-area-pin',
  html: `<div style="width:30px;height:30px;border-radius:9999px;background:#4f46e5;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(79,70,229,0.5);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700;">🎓</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
  popupAnchor: [0, -14],
})

const selectedIcon = L.divIcon({
  className: 'ufg-selected-pin',
  html: `<div style="width:36px;height:36px;border-radius:9999px;background:#059669;border:3px solid #ffffff;box-shadow:0 6px 18px rgba(5,150,105,0.6);display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px;font-weight:700;">🎓</div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -16],
})

function MapController({ center, zoom, fitPoints }) {
  const map = useMap()
  useEffect(() => {
    if (fitPoints && fitPoints.length >= 2) {
      const bounds = L.latLngBounds(fitPoints.map((p) => [p.latitude, p.longitude]))
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14, animate: true })
      return
    }
    if (center && center[0] != null && center[1] != null) {
      map.setView(center, zoom, { animate: true })
    }
  }, [center, zoom, fitPoints, map])
  return null
}

function ClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng)
      }
    },
  })
  return null
}

export default function UniversityMap({
  markers = [],
  center = [25, 10],
  zoom = 2,
  height = '480px',
  clickedPoint = null,
  radiusMeters = 12000,
  selectedId = null,
  fitPoints = null,
  onMapClick = null,
  onMarkerClick = null,
}) {
  const valid = markers.filter(
    (m) => typeof m.latitude === 'number' && typeof m.longitude === 'number'
  )

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft ${
        onMapClick ? 'cursor-crosshair' : ''
      }`}
      style={{ height }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController center={center} zoom={zoom} fitPoints={fitPoints} />
        <ClickHandler onMapClick={onMapClick} />

        {clickedPoint && (
          <>
            <Circle
              center={[clickedPoint.lat, clickedPoint.lng]}
              radius={radiusMeters}
              pathOptions={{
                color: '#4f46e5',
                weight: 1.5,
                fillColor: '#6366f1',
                fillOpacity: 0.12,
                dashArray: '6 4',
              }}
            />
            <CircleMarker
              center={[clickedPoint.lat, clickedPoint.lng]}
              radius={7}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: '#ef4444',
                fillOpacity: 1,
              }}
            >
              <Popup>
                <div className="text-xs">
                  <p className="font-bold text-slate-900">Selected Area Center</p>
                  <p className="text-slate-600">
                    {clickedPoint.label || `${clickedPoint.lat.toFixed(4)}, ${clickedPoint.lng.toFixed(4)}`}
                  </p>
                </div>
              </Popup>
            </CircleMarker>
          </>
        )}

        {valid.map((m, idx) => {
          const isSelected = selectedId != null && (m.id === selectedId || m.place_id === selectedId)
          const icon = isSelected
            ? selectedIcon
            : m.isAreaResult
            ? areaIcon
            : new L.Icon.Default()
          return (
            <Marker
              key={m.id || m.place_id || `${m.latitude}-${idx}`}
              position={[m.latitude, m.longitude]}
              icon={icon}
              eventHandlers={{
                click: () => onMarkerClick?.(m),
              }}
            >
              <Popup>
                <div className="min-w-[210px] space-y-1.5 text-xs">
                  {m.image_url && (
                    <img
                      src={m.image_url}
                      alt={m.name}
                      className="mb-1.5 h-20 w-full rounded-lg object-cover"
                    />
                  )}
                  <p className="font-bold leading-snug text-slate-900">{m.name}</p>
                  {m.rating && (
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                      {m.rating}
                      {m.reviews ? ` (${m.reviews.toLocaleString()} reviews)` : ''}
                    </p>
                  )}
                  {m.country && <p className="text-slate-600">{m.city ? `${m.city}, ` : ''}{m.country}</p>}
                  {m.address && <p className="text-[11px] text-slate-500">{m.address}</p>}
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {m.id && (
                      <Link
                        to={`/universities/${m.id}`}
                        className="font-semibold text-brand-600 hover:underline"
                      >
                        Details
                      </Link>
                    )}
                    {m.website && (
                      <a
                        href={m.website}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        Website
                      </a>
                    )}
                    {m.google_maps_url && (
                      <a
                        href={m.google_maps_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-emerald-700 hover:underline"
                      >
                        Google Maps
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
