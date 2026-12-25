import os
import time
import pytest
import requests
from backend.app import app
from backend.config import Config


def _signin_super_admin() -> str:
    email = os.getenv("INITIAL_SUPER_ADMIN_EMAIL", "jaswanth16117@gmail.com")
    password = os.getenv("INITIAL_SUPER_ADMIN_PASSWORD", "ArtfulAdmin@2026")
    res = requests.post(
        f"{Config.SUPABASE_URL.rstrip('/')}/auth/v1/token?grant_type=password",
        headers={
            "apikey": Config.SUPABASE_PUBLISHABLE_KEY,
            "Content-Type": "application/json",
        },
        json={"email": email, "password": password},
        timeout=10,
    )
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


@pytest.fixture(scope="module")
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_chapters_existing_and_upcoming_crud(client):
    token = _signin_super_admin()
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Verify all 4 chapters and seeded existing events are returned
    admin_res = client.get("/api/admin/events", headers=headers)
    assert admin_res.status_code == 200
    body = admin_res.get_json()
    chapters = {c["id"] for c in body["chapters"]}
    assert chapters == {"chapter-01", "chapter-02", "chapter-03", "chapter-04"}

    existing = [e for e in body["events"] if e["event_type"] == "existing"]
    existing_chapters = {e["chapter"] for e in existing}
    assert existing_chapters == {"chapter-01", "chapter-02", "chapter-03", "chapter-04"}
    assert len(existing) >= 29

    # 2. Verify editing an ALREADY EXISTING event works and reflects on public API
    theatre = next(e for e in existing if e["slug"] == "theatre")
    orig_venue = theatre["venue"]
    test_venue = f"{orig_venue} (Verified {int(time.time())})"

    try:
        upd = client.put(
            f"/api/admin/events/{theatre['id']}",
            headers=headers,
            json={
                "chapter": theatre["chapter"],
                "event_type": "existing",
                "item_number": theatre["item_number"],
                "display_order": theatre["display_order"],
                "title": theatre["title"],
                "short_summary": theatre["short_summary"],
                "description": theatre["description"],
                "category": theatre["category"],
                "tag": theatre["tag"],
                "instructor": theatre["instructor"],
                "schedule_label": theatre["schedule_label"],
                "cohort_limit": theatre["cohort_limit"],
                "venue": test_venue,
                "max_capacity": theatre["max_capacity"],
                "status": "Published",
            },
        )
        assert upd.status_code == 200, upd.get_data(as_text=True)
        assert upd.get_json()["event"]["venue"] == test_venue

        pub = client.get("/api/public/events")
        assert pub.status_code == 200
        pub_theatre = next(
            e for e in pub.get_json()["existing_events"] if e["slug"] == "theatre"
        )
        assert pub_theatre["venue"] == test_venue
    finally:
        # Restore original venue
        client.put(
            f"/api/admin/events/{theatre['id']}",
            headers=headers,
            json={
                "chapter": theatre["chapter"],
                "event_type": "existing",
                "item_number": theatre["item_number"],
                "display_order": theatre["display_order"],
                "title": theatre["title"],
                "short_summary": theatre["short_summary"],
                "description": theatre["description"],
                "category": theatre["category"],
                "tag": theatre["tag"],
                "instructor": theatre["instructor"],
                "schedule_label": theatre["schedule_label"],
                "cohort_limit": theatre["cohort_limit"],
                "venue": orig_venue,
                "max_capacity": theatre["max_capacity"],
                "status": "Published",
            },
        )

    # 3. Verify creating and editing an UPCOMING event linked to a specific chapter item works and cleanup
    created_res = client.post(
        "/api/admin/events",
        headers=headers,
        json={
            "chapter": "chapter-02",
            "event_type": "upcoming",
            "parent_slug": "pottery",
            "title": "Pottery Autumn Intensive",
            "category": "Workshop",
            "tag": "POTTERY",
            "instructor": "Meera Nair",
            "venue": "Clay Studio",
            "event_date": "2026-12-30",
            "status": "Published",
        },
    )
    assert created_res.status_code == 201
    new_id = created_res.get_json()["event"]["id"]

    try:
        pub2 = client.get("/api/public/events").get_json()
        assert any(
            e["id"] == new_id and e["chapter"] == "chapter-02" and e["parent_slug"] == "pottery"
            for e in pub2["upcoming_events"]
        )
    finally:
        del_res = client.delete(f"/api/admin/events/{new_id}", headers=headers)
        assert del_res.status_code == 200
