import logging
from typing import Any, Dict, List, Optional
from urllib.parse import quote

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

SERPAPI_URL = "https://serpapi.com/search.json"
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"


class MapsService:
    """Google Maps lookup via SerpApi, with clearly labeled real Nominatim geocoding fallback."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self.timeout = httpx.Timeout(self.settings.http_timeout_seconds)

    @property
    def serpapi_configured(self) -> bool:
        return bool(self.settings.serpapi_api_key and self.settings.serpapi_api_key.strip())

    def _build_gmaps_link(self, name: str, lat: Optional[float] = None, lng: Optional[float] = None) -> str:
        if lat is not None and lng is not None:
            return f"https://www.google.com/maps/search/?api=1&query={lat},{lng}"
        return f"https://www.google.com/maps/search/?api=1&query={quote(name)}"

    async def get_university_location(
        self,
        university_name: str,
        country: Optional[str] = None,
    ) -> Dict[str, Any]:
        query = f"{university_name} {country or ''}".strip()

        if self.serpapi_configured:
            try:
                params = {
                    "engine": "google_maps",
                    "q": query,
                    "type": "search",
                    "api_key": self.settings.serpapi_api_key.strip(),
                }
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    resp = await client.get(SERPAPI_URL, params=params)
                    resp.raise_for_status()
                    data = resp.json()

                place = data.get("place_results")
                if not place and isinstance(data.get("local_results"), list) and data["local_results"]:
                    place = data["local_results"][0]

                if place:
                    gps = place.get("gps_coordinates") or {}
                    lat = gps.get("latitude")
                    lng = gps.get("longitude")
                    return {
                        "university": place.get("title") or university_name,
                        "country": country,
                        "address": place.get("address"),
                        "latitude": lat,
                        "longitude": lng,
                        "place_id": place.get("place_id") or place.get("data_id"),
                        "google_maps_url": place.get("link") or self._build_gmaps_link(query, lat, lng),
                        "rating": place.get("rating"),
                        "reviews": place.get("reviews"),
                        "data_source": "serpapi_google_maps",
                        "warning": None,
                    }
            except Exception as exc:
                logger.warning("SerpApi lookup failed for %s: %s", query, exc)

        try:
            headers = {"User-Agent": "UniversityFinderGlobal/1.0 (educational project)"}
            params = {
                "q": query,
                "format": "json",
                "limit": 1,
                "addressdetails": 1,
            }
            async with httpx.AsyncClient(timeout=self.timeout, headers=headers) as client:
                resp = await client.get(NOMINATIM_URL, params=params)
                resp.raise_for_status()
                items = resp.json()

            if isinstance(items, list) and items:
                item = items[0]
                lat = float(item["lat"])
                lng = float(item["lon"])
                warn = (
                    "SERPAPI_API_KEY is not configured; coordinates were retrieved via OpenStreetMap Nominatim."
                    if not self.serpapi_configured
                    else "SerpApi returned no match; coordinates were retrieved via OpenStreetMap Nominatim."
                )
                return {
                    "university": university_name,
                    "country": country,
                    "address": item.get("display_name"),
                    "latitude": lat,
                    "longitude": lng,
                    "place_id": str(item.get("place_id")) if item.get("place_id") else None,
                    "google_maps_url": self._build_gmaps_link(query, lat, lng),
                    "rating": None,
                    "reviews": None,
                    "data_source": "openstreetmap_nominatim",
                    "warning": warn,
                }
        except Exception as exc:
            logger.warning("Nominatim geocoding failed for %s: %s", query, exc)

        return {
            "university": university_name,
            "country": country,
            "address": None,
            "latitude": None,
            "longitude": None,
            "place_id": None,
            "google_maps_url": self._build_gmaps_link(query),
            "rating": None,
            "reviews": None,
            "data_source": "unavailable",
            "warning": (
                "Could not verify coordinates. Configure SERPAPI_API_KEY in backend/.env for Google Maps lookup."
            ),
        }

    async def get_nearby_places(
        self,
        university_name: str,
        category: str = "student accommodation",
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
    ) -> Dict[str, Any]:
        search_query = f"{category} near {university_name}".strip()
        if not self.serpapi_configured:
            return {
                "university": university_name,
                "query": search_query,
                "places": [],
                "data_source": "unavailable",
                "warning": (
                    "Nearby places search requires SERPAPI_API_KEY in backend/.env. "
                    "No placeholder places were generated."
                ),
            }

        try:
            params: Dict[str, Any] = {
                "engine": "google_maps",
                "q": search_query,
                "type": "search",
                "api_key": self.settings.serpapi_api_key.strip(),
            }
            if latitude is not None and longitude is not None:
                params["ll"] = f"@{latitude},{longitude},14z"

            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.get(SERPAPI_URL, params=params)
                resp.raise_for_status()
                data = resp.json()

            places: List[Dict[str, Any]] = []
            for item in (data.get("local_results") or [])[:8]:
                gps = item.get("gps_coordinates") or {}
                lat = gps.get("latitude")
                lng = gps.get("longitude")
                places.append(
                    {
                        "title": item.get("title") or "Unnamed place",
                        "address": item.get("address"),
                        "category": item.get("type") or category,
                        "rating": item.get("rating"),
                        "reviews": item.get("reviews"),
                        "latitude": lat,
                        "longitude": lng,
                        "google_maps_url": item.get("link") or self._build_gmaps_link(item.get("title", search_query), lat, lng),
                        "data_source": "serpapi_google_maps",
                    }
                )
            return {
                "university": university_name,
                "query": search_query,
                "places": places,
                "data_source": "serpapi_google_maps",
                "warning": None if places else "No nearby results returned by SerpApi.",
            }
        except Exception as exc:
            logger.warning("SerpApi nearby search failed: %s", exc)
            return {
                "university": university_name,
                "query": search_query,
                "places": [],
                "data_source": "serpapi_google_maps",
                "warning": f"SerpApi nearby search error: {exc}",
            }

    async def reverse_geocode(self, latitude: float, longitude: float) -> Dict[str, Optional[str]]:
        headers = {"User-Agent": "UniversityFinderGlobal/1.0 (https://github.com/university-finder-global)"}
        params = {
            "lat": latitude,
            "lon": longitude,
            "format": "json",
            "zoom": 10,
            "addressdetails": 1,
        }
        try:
            async with httpx.AsyncClient(timeout=self.timeout, headers=headers) as client:
                resp = await client.get("https://nominatim.openstreetmap.org/reverse", params=params)
                if resp.status_code != 200:
                    return {"area_label": None, "city": None, "state": None, "country": None}
                data = resp.json()
                addr = data.get("address") or {}
                city = (
                    addr.get("city")
                    or addr.get("town")
                    or addr.get("village")
                    or addr.get("county")
                    or addr.get("municipality")
                )
                state = addr.get("state") or addr.get("region")
                country = addr.get("country")
                parts = [p for p in [city, state, country] if p]
                area_label = ", ".join(parts) if parts else data.get("display_name")
                return {
                    "area_label": area_label,
                    "city": city,
                    "state": state,
                    "country": country,
                }
        except Exception as exc:
            logger.warning("Reverse geocode failed for %s,%s: %s", latitude, longitude, exc)
            return {"area_label": None, "city": None, "state": None, "country": None}

    async def find_universities_in_area(
        self,
        latitude: float,
        longitude: float,
        zoom: int = 12,
        limit: int = 20,
    ) -> Dict[str, Any]:
        geo = await self.reverse_geocode(latitude, longitude)
        area_label = geo.get("area_label") or f"{latitude:.4f}, {longitude:.4f}"
        city = geo.get("city")
        state = geo.get("state")
        country = geo.get("country")

        if self.serpapi_configured:
            try:
                query = f"universities in {city or state or country}" if (city or state or country) else "universities"
                params: Dict[str, Any] = {
                    "engine": "google_maps",
                    "q": query,
                    "type": "search",
                    "ll": f"@{latitude},{longitude},{zoom}z",
                    "api_key": self.settings.serpapi_api_key.strip(),
                }
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    resp = await client.get(SERPAPI_URL, params=params)
                    resp.raise_for_status()
                    data = resp.json()

                results: List[Dict[str, Any]] = []
                for item in (data.get("local_results") or [])[:limit]:
                    gps = item.get("gps_coordinates") or {}
                    lat = gps.get("latitude")
                    lng = gps.get("longitude")
                    if lat is None or lng is None:
                        continue
                    name = (item.get("title") or "").strip()
                    if not name:
                        continue
                    results.append(
                        {
                            "name": name,
                            "country": country or "",
                            "city": city or state,
                            "state_province": state,
                            "address": item.get("address"),
                            "latitude": float(lat),
                            "longitude": float(lng),
                            "place_id": item.get("place_id") or item.get("data_id"),
                            "website": item.get("website"),
                            "image_url": item.get("thumbnail"),
                            "rating": item.get("rating"),
                            "reviews": item.get("reviews"),
                            "university_type": item.get("type"),
                            "google_maps_url": item.get("link") or self._build_gmaps_link(name, float(lat), float(lng)),
                            "data_source": "serpapi_google_maps",
                        }
                    )
                return {
                    "area_label": area_label,
                    "city": city,
                    "state": state,
                    "country": country,
                    "latitude": latitude,
                    "longitude": longitude,
                    "zoom": zoom,
                    "universities": results,
                    "data_source": "serpapi_google_maps",
                    "warning": None if results else f"No universities returned by Google Maps near {area_label}. Try zooming out or clicking a city.",
                }
            except Exception as exc:
                logger.warning("SerpApi universities-in-area failed: %s", exc)
                return {
                    "area_label": area_label,
                    "city": city,
                    "state": state,
                    "country": country,
                    "latitude": latitude,
                    "longitude": longitude,
                    "zoom": zoom,
                    "universities": [],
                    "data_source": "serpapi_google_maps",
                    "warning": f"Google Maps search error: {exc}",
                }

        return {
            "area_label": area_label,
            "city": city,
            "state": state,
            "country": country,
            "latitude": latitude,
            "longitude": longitude,
            "zoom": zoom,
            "universities": [],
            "data_source": "unavailable",
            "warning": "SERPAPI_API_KEY is required to search universities by clicking any map coordinate.",
        }

    def get_directions_link(self, destination: str, origin: Optional[str] = None) -> Dict[str, Any]:
        dest = quote(destination.strip())
        if origin and origin.strip():
            orig = quote(origin.strip())
            url = f"https://www.google.com/maps/dir/?api=1&origin={orig}&destination={dest}"
        else:
            url = f"https://www.google.com/maps/dir/?api=1&destination={dest}"
        return {
            "origin": origin,
            "destination": destination,
            "google_maps_directions_url": url,
            "data_source": "google_maps_link",
        }


maps_service = MapsService()
