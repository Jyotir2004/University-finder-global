import asyncio
import json
from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app


def main():
    init_db()
    with TestClient(app) as client:
        r = client.get("/api/health")
        print("HEALTH:", r.status_code, json.dumps(r.json(), indent=2))
        assert r.status_code == 200

        r = client.get("/api/universities/global?limit=12")
        print("GLOBAL UNIS:", r.status_code)
        data = r.json()
        print("  total:", data["total"], "sources:", data["sources"], "warning:", data.get("warning"))
        for u in data["items"][:5]:
            print(f"  - {u['name']} ({u['country']}) | img={bool(u.get('image_url'))} | web={u.get('website')}")

        r = client.post("/api/chat/start", json={})
        assert r.status_code == 200
        chat_id = r.json()["chat_id"]
        print("CHAT STARTED:", chat_id)

        r = client.post(
            "/api/chat/message",
            json={
                "chat_id": chat_id,
                "message": "Hi, my name is Priya. I have a Bachelor's in CS with 8.6 CGPA from India. I want a Master's in Artificial Intelligence in Germany.",
                "input_mode": "text",
            },
        )
        print("CHAT TURN 1:", r.status_code)
        t1 = r.json()
        print("  intent:", t1["intent"])
        print("  agents_used:", t1["agents_used"])
        print("  reply:", t1["reply"][:250])
        print("  profile:", {k: t1["profile"].get(k) for k in ["full_name", "current_country", "qualification", "cgpa", "desired_degree", "academic_domain", "preferred_countries"]})
        print("  recommendations_count:", len(t1.get("recommendations", [])))
        if t1.get("recommendations"):
            for rec in t1["recommendations"][:3]:
                print(f"    * {rec['university']['name']} ({rec['university']['country']}) score={rec['match_score']} tier={rec['tier']} elig={rec['eligibility_status']}")
        if t1.get("warning"):
            print("  warning:", t1["warning"])

        r2 = client.post(
            "/api/chat/message",
            json={
                "chat_id": chat_id,
                "message": "What scholarships are available for me?",
                "input_mode": "text",
            },
        )
        t2 = r2.json()
        print("CHAT TURN 2 (conditional routing):", r2.status_code)
        print("  intent:", t2["intent"])
        print("  agents_used:", t2["agents_used"])
        print("  reply:", t2["reply"][:250])

        if data["items"]:
            first = data["items"][0]
            r = client.get(
                "/api/maps/university-location",
                params={"name": first["name"], "country": first["country"], "university_id": first["id"]},
            )
            print("MAPS:", r.status_code, r.json())

        r = client.post("/api/audio/text-to-speech", json={"text": "Welcome to University Finder Global!"})
        print("ELEVENLABS TTS:", r.status_code, "content-type:", r.headers.get("content-type"), "bytes:", len(r.content))
        if r.status_code != 200:
            print("  TTS detail:", r.text[:300])

        r_sch = client.get("/api/scholarships")
        print("SCHOLARSHIPS:", r_sch.status_code, "count:", len(r_sch.json()))

        if data["items"]:
            r_app = client.post("/api/applications", json={"chat_id": chat_id, "university_id": data["items"][0]["id"], "status": "shortlisted"})
            print("APP CREATE:", r_app.status_code, r_app.json().get("id"))
            if r_app.status_code == 200:
                app_id = r_app.json()["id"]
                client.delete(f"/api/applications/{app_id}")

        r_del = client.delete(f"/api/chat/{chat_id}")
        print("CLEANUP TEST CHAT:", r_del.status_code)


if __name__ == "__main__":
    main()
