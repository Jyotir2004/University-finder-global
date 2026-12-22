from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import University
from app.schemas.schemas import (
    AreaUniversitiesResponse,
    AreaUniversityItem,
    MapLocationResponse,
    NearbyResponse,
)
from app.services.maps_service import maps_service
from app.services.university_service import _infer_domains_from_name, normalize_country

router = APIRouter(prefix="/api/maps", tags=["Maps"])


@router.get("/university-location", response_model=MapLocationResponse)
async def get_university_location(
    name: str = Query(..., min_length=2),
    country: Optional[str] = Query(default=None),
    university_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    uni = None
    if university_id:
        uni = db.query(University).filter(University.id == university_id).first()
    if uni and uni.latitude is not None and uni.longitude is not None:
        return MapLocationResponse(
            university=uni.name,
            country=uni.country,
            address=uni.address,
            latitude=uni.latitude,
            longitude=uni.longitude,
            place_id=uni.place_id,
            google_maps_url=uni.google_maps_url,
            data_source="cached_verified_location",
            warning=None,
        )

    loc = await maps_service.get_university_location(name, country)
    if uni and loc.get("latitude") is not None and loc.get("longitude") is not None:
        uni.latitude = loc["latitude"]
        uni.longitude = loc["longitude"]
        uni.address = loc.get("address") or uni.address
        uni.place_id = loc.get("place_id") or uni.place_id
        uni.google_maps_url = loc.get("google_maps_url") or uni.google_maps_url
        db.commit()

    return MapLocationResponse(**loc)


@router.get("/nearby", response_model=NearbyResponse)
async def get_nearby(
    name: str = Query(..., min_length=2),
    category: str = Query(default="student accommodation"),
    latitude: Optional[float] = Query(default=None),
    longitude: Optional[float] = Query(default=None),
):
    data = await maps_service.get_nearby_places(
        university_name=name,
        category=category,
        latitude=latitude,
        longitude=longitude,
    )
    return NearbyResponse(**data)


@router.get("/universities-in-area", response_model=AreaUniversitiesResponse)
async def get_universities_in_area(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    zoom: int = Query(default=12, ge=4, le=16),
    limit: int = Query(default=20, ge=1, le=30),
    db: Session = Depends(get_db),
):
    data = await maps_service.find_universities_in_area(
        latitude=lat,
        longitude=lng,
        zoom=zoom,
        limit=limit,
    )
    now = datetime.now(timezone.utc)
    items = []
    for raw in data.get("universities") or []:
        name = raw["name"]
        country = normalize_country(raw.get("country") or data.get("country") or "Unknown")
        existing = (
            db.query(University)
            .filter(
                func.lower(University.name) == name.lower(),
                func.lower(University.country) == country.lower(),
            )
            .first()
        )
        if existing:
            if existing.latitude is None:
                existing.latitude = raw["latitude"]
                existing.longitude = raw["longitude"]
            if not existing.address and raw.get("address"):
                existing.address = raw["address"]
            if not existing.place_id and raw.get("place_id"):
                existing.place_id = raw["place_id"]
            if not existing.google_maps_url and raw.get("google_maps_url"):
                existing.google_maps_url = raw["google_maps_url"]
            if not existing.website and raw.get("website"):
                existing.website = raw["website"]
            if not existing.image_url and raw.get("image_url"):
                existing.image_url = raw["image_url"]
            existing.last_verified_at = now
            uni_id = existing.id
        else:
            uni = University(
                name=name,
                country=country,
                city=raw.get("city") or data.get("city"),
                state_province=raw.get("state_province") or data.get("state"),
                address=raw.get("address"),
                latitude=raw["latitude"],
                longitude=raw["longitude"],
                place_id=raw.get("place_id"),
                website=raw.get("website"),
                image_url=raw.get("image_url"),
                google_maps_url=raw.get("google_maps_url"),
                university_type=raw.get("university_type"),
                academic_domains=_infer_domains_from_name(name),
                data_source=raw.get("data_source", "serpapi_google_maps"),
                source_url=raw.get("google_maps_url"),
                last_verified_at=now,
            )
            db.add(uni)
            db.flush()
            uni_id = uni.id

        items.append(
            AreaUniversityItem(
                id=uni_id,
                name=name,
                country=country,
                city=raw.get("city") or data.get("city"),
                state_province=raw.get("state_province") or data.get("state"),
                address=raw.get("address"),
                latitude=raw["latitude"],
                longitude=raw["longitude"],
                place_id=raw.get("place_id"),
                website=raw.get("website"),
                image_url=raw.get("image_url"),
                rating=raw.get("rating"),
                reviews=raw.get("reviews"),
                university_type=raw.get("university_type"),
                google_maps_url=raw.get("google_maps_url"),
                data_source=raw.get("data_source", "serpapi_google_maps"),
            )
        )
    if items:
        db.commit()

    return AreaUniversitiesResponse(
        area_label=data["area_label"],
        city=data.get("city"),
        state=data.get("state"),
        country=data.get("country"),
        latitude=lat,
        longitude=lng,
        zoom=zoom,
        universities=items,
        data_source=data["data_source"],
        warning=data.get("warning"),
    )


@router.get("/directions")
def get_directions(
    destination: str = Query(..., min_length=2),
    origin: Optional[str] = Query(default=None),
):
    return maps_service.get_directions_link(destination=destination, origin=origin)
