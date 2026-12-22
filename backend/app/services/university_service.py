import asyncio
import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote

import httpx
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.models import University

logger = logging.getLogger(__name__)

FEATURED_TARGETS: List[Tuple[str, str]] = [
    ("University of Oxford", "United Kingdom"),
    ("Imperial College London", "United Kingdom"),
    ("Harvard University", "United States"),
    ("Massachusetts Institute of Technology", "United States"),
    ("Stanford University", "United States"),
    ("Technical University of Munich", "Germany"),
    ("Heidelberg University", "Germany"),
    ("University of Toronto", "Canada"),
    ("University of British Columbia", "Canada"),
    ("University of Melbourne", "Australia"),
    ("Australian National University", "Australia"),
    ("Sorbonne University", "France"),
    ("University of Tokyo", "Japan"),
    ("National University of Singapore", "Singapore"),
    ("Nanyang Technological University", "Singapore"),
    ("Indian Institute of Technology Bombay", "India"),
    ("Indian Institute of Science", "India"),
    ("Delft University of Technology", "Netherlands"),
    ("University of Amsterdam", "Netherlands"),
    ("ETH Zurich", "Switzerland"),
    ("University of Copenhagen", "Denmark"),
    ("KTH Royal Institute of Technology", "Sweden"),
    ("Seoul National University", "South Korea"),
    ("University of Auckland", "New Zealand"),
]

GLOBAL_COUNTRIES = [
    "United States",
    "United Kingdom",
    "Canada",
    "Germany",
    "Australia",
    "France",
    "Japan",
    "Singapore",
    "India",
    "Netherlands",
    "Switzerland",
    "Sweden",
    "South Korea",
    "New Zealand",
    "Ireland",
    "Italy",
    "Spain",
]

COUNTRY_ALIASES = {
    "usa": "United States",
    "us": "United States",
    "u.s.": "United States",
    "united states of america": "United States",
    "america": "United States",
    "uk": "United Kingdom",
    "u.k.": "United Kingdom",
    "britain": "United Kingdom",
    "england": "United Kingdom",
    "great britain": "United Kingdom",
    "uae": "United Arab Emirates",
    "holland": "Netherlands",
    "korea": "South Korea",
    "republic of korea": "South Korea",
}

ACADEMIC_DOMAIN_KEYWORDS = [
    "Computer Science",
    "Artificial Intelligence",
    "Machine Learning",
    "Data Science",
    "Cybersecurity",
    "Information Technology",
    "Engineering",
    "Medicine",
    "Biotechnology",
    "Business Administration",
    "Finance",
    "Economics",
    "Law",
    "Architecture",
    "Arts",
    "Design",
    "Environmental Science",
    "Physics",
    "Mathematics",
]


def normalize_country(country: Optional[str]) -> str:
    if not country:
        return ""
    cleaned = country.strip()
    return COUNTRY_ALIASES.get(cleaned.lower(), cleaned)


def _clean_url(url: Optional[str]) -> Optional[str]:
    if not url:
        return None
    u = url.strip()
    if u and not u.startswith(("http://", "https://")):
        return "https://" + u
    return u


def _infer_domains_from_name(name: str) -> List[str]:
    low = name.lower()
    domains: List[str] = []
    if any(k in low for k in ["technology", "technical", "polytechnic", "engineering", "institute of technology", "mit", "eth", "iit"]):
        domains.extend(["Engineering", "Computer Science", "Artificial Intelligence", "Data Science"])
    if any(k in low for k in ["medical", "medicine", "health", "pharmacy", "hospital"]):
        domains.extend(["Medicine", "Biotechnology"])
    if any(k in low for k in ["business", "management", "economics", "finance", "commerce", "school of economics"]):
        domains.extend(["Business Administration", "Finance", "Economics"])
    if any(k in low for k in ["law", "legal"]):
        domains.append("Law")
    if any(k in low for k in ["art", "design", "music", "film", "fine arts", "architecture"]):
        domains.extend(["Arts", "Design", "Architecture"])
    if any(k in low for k in ["science", "research"]):
        domains.extend(["Physics", "Mathematics", "Biotechnology", "Environmental Science"])
    if not domains:
        domains.extend(["Computer Science", "Business Administration", "Engineering", "Medicine", "Arts"])
    return list(dict.fromkeys(domains))


class UniversityService:
    """Fetches real universities from Hipo + API Ninjas, enriches via Wikipedia, caches in SQLite."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self.timeout = httpx.Timeout(self.settings.http_timeout_seconds)

    async def fetch_hipo(
        self,
        name: Optional[str] = None,
        country: Optional[str] = None,
        limit: int = 40,
    ) -> List[Dict[str, Any]]:
        params: Dict[str, str] = {}
        if name:
            params["name"] = name.strip()
        if country:
            params["country"] = normalize_country(country)

        try:
            async with httpx.AsyncClient(timeout=self.timeout, follow_redirects=True) as client:
                resp = await client.get(self.settings.hipo_api_url, params=params)
                resp.raise_for_status()
                data = resp.json()
                if not isinstance(data, list):
                    return []
                results: List[Dict[str, Any]] = []
                for item in data[:limit]:
                    web_pages = item.get("web_pages") or []
                    domains = item.get("domains") or []
                    results.append(
                        {
                            "name": (item.get("name") or "").strip(),
                            "country": (item.get("country") or "").strip(),
                            "alpha_two_code": item.get("alpha_two_code"),
                            "state_province": item.get("state-province"),
                            "domain": domains[0] if domains else None,
                            "website": _clean_url(web_pages[0]) if web_pages else None,
                            "data_source": "hipo_university_api",
                            "source_url": self.settings.hipo_api_url,
                        }
                    )
                return [r for r in results if r["name"] and r["country"]]
        except Exception as exc:
            logger.warning("Hipo API lookup failed (name=%s, country=%s): %s", name, country, exc)
            return []

    async def fetch_api_ninjas(
        self,
        name: Optional[str] = None,
        country: Optional[str] = None,
        limit: int = 30,
    ) -> List[Dict[str, Any]]:
        api_key = (self.settings.api_ninjas_api_key or "").strip()
        if not api_key:
            return []

        params: Dict[str, str] = {}
        if name:
            params["name"] = name.strip()
        if country:
            params["country"] = normalize_country(country)

        key_candidates = [api_key]
        stripped = api_key.rstrip("-_ ")
        if stripped and stripped != api_key:
            key_candidates.append(stripped)

        url = "https://api.api-ninjas.com/v1/university"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for candidate in key_candidates:
                try:
                    resp = await client.get(url, params=params, headers={"X-Api-Key": candidate})
                    if resp.status_code in (400, 401, 403):
                        logger.warning("API Ninjas rejected key (status %s)", resp.status_code)
                        continue
                    resp.raise_for_status()
                    data = resp.json()
                    if not isinstance(data, list):
                        return []
                    results: List[Dict[str, Any]] = []
                    for item in data[:limit]:
                        web_pages = item.get("web_pages") or []
                        domains = item.get("domains") or []
                        results.append(
                            {
                                "name": (item.get("name") or "").strip(),
                                "country": (item.get("country") or "").strip(),
                                "alpha_two_code": item.get("alpha_two_code"),
                                "state_province": item.get("state-province"),
                                "domain": domains[0] if domains else None,
                                "website": _clean_url(web_pages[0]) if web_pages else None,
                                "data_source": "api_ninjas_university_api",
                                "source_url": url,
                            }
                        )
                    return [r for r in results if r["name"] and r["country"]]
                except Exception as exc:
                    logger.warning("API Ninjas request failed: %s", exc)
        return []

    async def fetch_wikipedia_summary(self, university_name: str) -> Dict[str, Optional[str]]:
        """Fetch verified thumbnail image and concise description from MediaWiki API."""
        url = "https://en.wikipedia.org/w/api.php"
        params = {
            "action": "query",
            "titles": university_name,
            "redirects": 1,
            "prop": "pageimages|extracts|info",
            "inprop": "url",
            "exintro": 1,
            "explaintext": 1,
            "exchars": 420,
            "piprop": "thumbnail",
            "pithumbsize": 800,
            "format": "json",
        }
        headers = {
            "User-Agent": "UniversityFinderGlobalApp/1.0 (https://github.com/university-finder-global; dev@universityfinderglobal.org)"
        }
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(10), headers=headers, follow_redirects=True) as client:
                resp = await client.get(url, params=params)
                if resp.status_code != 200:
                    return {"image_url": None, "description": None, "source_url": None}
                pages = (resp.json().get("query") or {}).get("pages") or {}
                for page_id, page in pages.items():
                    if str(page_id) == "-1":
                        continue
                    thumb = (page.get("thumbnail") or {}).get("source")
                    extract = (page.get("extract") or "").strip() or None
                    if extract and len(extract) > 420:
                        extract = extract[:417].rsplit(" ", 1)[0] + "..."
                    wiki_url = page.get("fullurl") or f"https://en.wikipedia.org/wiki/{quote(university_name.replace(' ', '_'))}"
                    return {
                        "image_url": thumb,
                        "description": extract,
                        "source_url": wiki_url,
                    }
                return {"image_url": None, "description": None, "source_url": None}
        except Exception as exc:
            logger.debug("Wikipedia API lookup failed for %s: %s", university_name, exc)
            return {"image_url": None, "description": None, "source_url": None}

    def upsert_universities(self, db: Session, records: List[Dict[str, Any]]) -> List[University]:
        saved: List[University] = []
        seen_keys = set()
        now = datetime.now(timezone.utc)

        for rec in records:
            name = (rec.get("name") or "").strip()
            country = normalize_country(rec.get("country") or "")
            if not name or not country:
                continue
            dedup_key = (name.lower(), country.lower())
            if dedup_key in seen_keys:
                continue
            seen_keys.add(dedup_key)

            existing = (
                db.query(University)
                .filter(
                    func.lower(University.name) == name.lower(),
                    func.lower(University.country) == country.lower(),
                )
                .first()
            )
            if existing:
                if rec.get("website") and not existing.website:
                    existing.website = rec["website"]
                if rec.get("domain") and not existing.domain:
                    existing.domain = rec["domain"]
                if rec.get("image_url") and not existing.image_url:
                    existing.image_url = rec["image_url"]
                if rec.get("description") and not existing.description:
                    existing.description = rec["description"]
                if rec.get("state_province") and not existing.state_province:
                    existing.state_province = rec["state_province"]
                if rec.get("alpha_two_code") and not existing.alpha_two_code:
                    existing.alpha_two_code = rec["alpha_two_code"]
                if rec.get("city") and not existing.city:
                    existing.city = rec["city"]
                if rec.get("latitude") is not None and existing.latitude is None:
                    existing.latitude = rec["latitude"]
                    existing.longitude = rec.get("longitude")
                if not existing.academic_domains:
                    existing.academic_domains = _infer_domains_from_name(existing.name)
                existing.last_verified_at = now
                saved.append(existing)
            else:
                uni = University(
                    name=name,
                    country=country,
                    alpha_two_code=rec.get("alpha_two_code"),
                    state_province=rec.get("state_province"),
                    city=rec.get("city") or rec.get("state_province"),
                    domain=rec.get("domain"),
                    website=rec.get("website"),
                    image_url=rec.get("image_url"),
                    description=rec.get("description"),
                    latitude=rec.get("latitude"),
                    longitude=rec.get("longitude"),
                    address=rec.get("address"),
                    academic_domains=rec.get("academic_domains") or _infer_domains_from_name(name),
                    data_source=rec.get("data_source", "hipo_university_api"),
                    source_url=rec.get("source_url"),
                    last_verified_at=now,
                )
                db.add(uni)
                saved.append(uni)

        db.commit()
        for uni in saved:
            db.refresh(uni)
        return saved

    async def enrich_university_media(self, db: Session, universities: List[University], max_count: int = 8) -> None:
        targets = [u for u in universities if not u.image_url or not u.description][:max_count]
        if not targets:
            return
        summaries = await asyncio.gather(
            *[self.fetch_wikipedia_summary(u.name) for u in targets],
            return_exceptions=True,
        )
        updated = False
        for uni, info in zip(targets, summaries):
            if isinstance(info, Exception) or not isinstance(info, dict):
                continue
            if info.get("image_url") and not uni.image_url:
                uni.image_url = info["image_url"]
                updated = True
            if info.get("description") and not uni.description:
                uni.description = info["description"]
                updated = True
            if info.get("source_url") and not uni.source_url:
                uni.source_url = info["source_url"]
                updated = True
        if updated:
            db.commit()

    async def ensure_global_seed(self, db: Session, min_count: int = 18) -> Tuple[List[University], List[str], Optional[str]]:
        """Populate real global universities from Hipo/API Ninjas if SQLite is empty or sparse."""
        current_count = db.query(func.count(University.id)).scalar() or 0
        sources: List[str] = []
        warning: Optional[str] = None

        if current_count >= min_count:
            unis = (
                db.query(University)
                .order_by(University.image_url.is_(None), University.id.asc())
                .all()
            )
            sources = sorted({u.data_source for u in unis if u.data_source})
            await self.enrich_university_media(db, unis, max_count=12)
            return unis, sources, None

        tasks = [self.fetch_hipo(name=name, country=country, limit=2) for name, country in FEATURED_TARGETS]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        records: List[Dict[str, Any]] = []
        for res in results:
            if isinstance(res, list):
                for item in res:
                    records.append(item)

        if not records:
            country_tasks = [
                self.fetch_hipo(country=c, limit=4)
                for c in GLOBAL_COUNTRIES[:10]
            ]
            c_results = await asyncio.gather(*country_tasks, return_exceptions=True)
            for res in c_results:
                if isinstance(res, list):
                    records.extend(res)

        if not records and self.settings.api_ninjas_api_key:
            ninja_tasks = [
                self.fetch_api_ninjas(country=c, limit=4)
                for c in GLOBAL_COUNTRIES[:8]
            ]
            n_results = await asyncio.gather(*ninja_tasks, return_exceptions=True)
            for res in n_results:
                if isinstance(res, list):
                    records.extend(res)

        if not records:
            warning = (
                "Live university discovery APIs (Hipo / API Ninjas) are temporarily unreachable. "
                "No fabricated records were added. Please retry when network access is available."
            )
            existing = db.query(University).all()
            return existing, sorted({u.data_source for u in existing}), warning

        target_names = {n.lower() for n, _ in FEATURED_TARGETS}
        exact = [r for r in records if r["name"].lower() in target_names]
        others = [r for r in records if r["name"].lower() not in target_names]
        ordered = exact + others

        saved = self.upsert_universities(db, ordered)
        await self.enrich_university_media(db, saved, max_count=20)
        unis = (
            db.query(University)
            .order_by(University.image_url.is_(None), University.id.asc())
            .all()
        )
        sources = sorted({u.data_source for u in unis if u.data_source})
        return unis, sources, warning

    async def search_universities(
        self,
        db: Session,
        query: Optional[str] = None,
        country: Optional[str] = None,
        domain: Optional[str] = None,
        limit: int = 30,
        fetch_live: bool = True,
    ) -> Tuple[List[University], List[str], Optional[str]]:
        norm_country = normalize_country(country) if country else None
        warning: Optional[str] = None

        if fetch_live and (query or norm_country):
            hipo_res, ninja_res = await asyncio.gather(
                self.fetch_hipo(name=query, country=norm_country, limit=25),
                self.fetch_api_ninjas(name=query, country=norm_country, limit=20),
                return_exceptions=True,
            )
            combined: List[Dict[str, Any]] = []
            if isinstance(hipo_res, list):
                combined.extend(hipo_res)
            if isinstance(ninja_res, list):
                combined.extend(ninja_res)
            if combined:
                saved = self.upsert_universities(db, combined)
                await self.enrich_university_media(db, saved, max_count=8)

        q = db.query(University)
        if norm_country:
            q = q.filter(func.lower(University.country).like(f"%{norm_country.lower()}%"))
        if query:
            like = f"%{query.strip().lower()}%"
            q = q.filter(
                or_(
                    func.lower(University.name).like(like),
                    func.lower(University.country).like(like),
                    func.lower(func.coalesce(University.city, "")).like(like),
                    func.lower(func.coalesce(University.description, "")).like(like),
                )
            )

        rows = q.order_by(University.image_url.is_(None), University.name.asc()).all()

        if domain:
            d_low = domain.strip().lower()
            filtered = [
                u for u in rows
                if any(d_low in (d or "").lower() for d in (u.academic_domains or []))
                or d_low in (u.name or "").lower()
                or d_low in (u.description or "").lower()
            ]
            if filtered:
                rows = filtered

        rows = rows[:limit]
        sources = sorted({u.data_source for u in rows if u.data_source})
        if not rows:
            warning = "No matching universities found from live APIs or cache. Try broadening your search."
        return rows, sources, warning


university_service = UniversityService()
