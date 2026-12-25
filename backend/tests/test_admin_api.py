from io import BytesIO
import os
import time
from PIL import Image
import pytest
import requests
from backend.app import app
from backend.config import Config
from backend.db import execute, fetch_one


def _supabase_signin(email: str, password: str) -> str:
    res = requests.post(
        f"{Config.SUPABASE_URL.rstrip('/')}/auth/v1/token?grant_type=password",
        headers={
            "apikey": Config.SUPABASE_PUBLISHABLE_KEY,
            "Content-Type": "application/json",
        },
        json={"email": email, "password": password},
        timeout=10,
    )
    assert res.status_code == 200, f"Sign-in failed for {email}: {res.text}"
    return res.json()["access_token"]


def _make_png_bytes(color=(232, 93, 117)) -> bytes:
    buf = BytesIO()
    img = Image.new("RGB", (64, 64), color=color)
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture(scope="module")
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


@pytest.fixture(scope="module")
def super_admin_token():
    email = os.getenv("INITIAL_SUPER_ADMIN_EMAIL", "jaswanth16117@gmail.com")
    password = os.getenv("INITIAL_SUPER_ADMIN_PASSWORD", "ArtfulAdmin@2026")
    return _supabase_signin(email, password)


def test_unauthenticated_blocked(client):
    for path in (
        "/api/admin/auth/me",
        "/api/admin/dashboard/stats",
        "/api/admin/participants",
        "/api/admin/events",
        "/api/admin/enquiries",
        "/api/admin/accounts",
        "/api/admin/activity-logs",
    ):
        res = client.get(path)
        assert res.status_code == 401, f"Expected 401 on {path}, got {res.status_code}"


def test_full_admin_workflow_and_rbac(client, super_admin_token):
    sa_headers = {"Authorization": f"Bearer {super_admin_token}"}
    ts = int(time.time())

    # 1. Verify Super Admin /me and login audit
    me = client.get("/api/admin/auth/me", headers=sa_headers)
    assert me.status_code == 200
    assert me.get_json()["admin"]["role"] == "super_admin"

    # 2. Dashboard stats & analytics
    stats = client.get("/api/admin/dashboard/stats", headers=sa_headers)
    assert stats.status_code == 200
    assert "total_participants" in stats.get_json()["stats"]

    analytics = client.get("/api/admin/dashboard/analytics", headers=sa_headers)
    assert analytics.status_code == 200

    # 3. Create, edit, publish event & upload/replace/delete image
    ev_res = client.post(
        "/api/admin/events",
        headers=sa_headers,
        json={
            "title": f"Test Theatre Lab {ts}",
            "description": "Integration test event",
            "category": "Theatre",
            "event_date": "2026-12-30",
            "start_time": "10:00 AM",
            "end_time": "1:00 PM",
            "venue": "Studio A",
            "max_capacity": 25,
            "status": "Draft",
        },
    )
    assert ev_res.status_code == 201, ev_res.get_data(as_text=True)
    event_id = ev_res.get_json()["event"]["id"]

    try:
        # Publish event
        pub = client.patch(
            f"/api/admin/events/{event_id}/status",
            headers=sa_headers,
            json={"status": "Published"},
        )
        assert pub.status_code == 200
        assert pub.get_json()["event"]["status"] == "Published"

        # Upload cover image
        img_up = client.post(
            f"/api/admin/events/{event_id}/images",
            headers=sa_headers,
            data={
                "is_cover": "true",
                "images": (BytesIO(_make_png_bytes()), "test-cover.png", "image/png"),
            },
            content_type="multipart/form-data",
        )
        assert img_up.status_code == 201, img_up.get_data(as_text=True)
        image_id = img_up.get_json()["images"][0]["id"]

        # Reject invalid upload
        bad_up = client.post(
            f"/api/admin/events/{event_id}/images",
            headers=sa_headers,
            data={
                "images": (BytesIO(b"not an image"), "bad.txt", "text/plain"),
            },
            content_type="multipart/form-data",
        )
        assert bad_up.status_code == 400

        # Public events endpoint returns published event with cover URL
        pub_events = client.get("/api/public/events")
        assert pub_events.status_code == 200
        matched = [e for e in pub_events.get_json()["events"] if e["id"] == event_id]
        assert len(matched) == 1
        cover_url = matched[0]["cover_image_url"]
        assert cover_url

        # If signed proxy URL, test downloading image bytes cleanly
        if cover_url.startswith("/api/storage/signed/"):
            media_res = client.get(cover_url)
            assert media_res.status_code == 200
            assert media_res.mimetype == "image/png"

        # Replace image
        rep = client.put(
            f"/api/admin/images/{image_id}/replace",
            headers=sa_headers,
            data={"image": (BytesIO(_make_png_bytes((13, 148, 136))), "replaced.png", "image/png")},
            content_type="multipart/form-data",
        )
        assert rep.status_code == 200, rep.get_data(as_text=True)

        # 4. Submit public registration linked to event (including sensitive fields)
        reg_res = client.post(
            "/api/public/registrations",
            json={
                "event_id": event_id,
                "fullname": "Test Minor Participant",
                "age": 15,
                "mobile": "9876543210",
                "email": f"participant-{ts}@gmail.com",
                "city": "Chennai",
                "program": "Theatre",
                "disability": "Yes",
                "disability_type": "Hearing",
                "health_conditions": "Asthma",
                "emergency_name": "Parent Contact",
                "emergency_relationship": "Mother",
                "emergency_phone": "9876500000",
                "parent_name": "Guardian Name",
                "parent_relationship": "Mother",
                "parent_phone": "9876500000",
                "parent_email": "guardian@gmail.com",
                "consents": "Participate, Media Use, Safety, Accuracy",
            },
        )
        assert reg_res.status_code == 201, reg_res.get_data(as_text=True)
        reg_id = reg_res.get_json()["id"]

        # Verify event deletion blocked when registrations exist (409)
        del_blocked = client.delete(f"/api/admin/events/{event_id}", headers=sa_headers)
        assert del_blocked.status_code == 409

        # List participants must NOT include sensitive fields
        p_list = client.get(f"/api/admin/participants?search=participant-{ts}", headers=sa_headers)
        assert p_list.status_code == 200
        p_items = p_list.get_json()["items"]
        assert len(p_items) == 1
        assert "health_conditions" not in p_items[0]
        assert "emergency_phone" not in p_items[0]
        assert "parent_name" not in p_items[0]

        # Detail view DOES include sensitive fields for authorized admin
        p_detail = client.get(f"/api/admin/participants/{reg_id}", headers=sa_headers)
        assert p_detail.status_code == 200
        sens = p_detail.get_json()["participant"]["sensitive"]
        assert sens["health_accessibility"]["health_conditions"] == "Asthma"
        assert sens["emergency_contact"]["emergency_name"] == "Parent Contact"
        assert sens["guardian_consent"]["is_minor"] is True

        # Export CSV
        csv_res = client.get(f"/api/admin/participants/export?search=participant-{ts}", headers=sa_headers)
        assert csv_res.status_code == 200
        assert "Test Minor Participant" in csv_res.get_data(as_text=True)

        # Delete participant
        del_p = client.delete(f"/api/admin/participants/{reg_id}", headers=sa_headers)
        assert del_p.status_code == 200

        # Delete image
        del_img = client.delete(f"/api/admin/images/{image_id}", headers=sa_headers)
        assert del_img.status_code == 200

    finally:
        # Clean up event
        execute("DELETE FROM public.registrations WHERE event_id = %s", (event_id,))
        client.delete(f"/api/admin/events/{event_id}", headers=sa_headers)

    # 5. Enquiries CRUD
    enq_res = client.post(
        "/api/public/enquiries",
        json={
            "fullname": "Test Enquirer",
            "email": f"enq-{ts}@gmail.com",
            "phone": "9876543211",
            "city": "Chennai",
            "role": "Teacher / Educator",
            "interests": "Teacher Training",
            "enquiry": "Interested in workshop schedule",
            "contact_method": "Email",
        },
    )
    assert enq_res.status_code == 201
    enq_id = enq_res.get_json()["id"]

    enq_status = client.patch(
        f"/api/admin/enquiries/{enq_id}/status",
        headers=sa_headers,
        json={"status": "Resolved"},
    )
    assert enq_status.status_code == 200
    assert enq_status.get_json()["enquiry"]["status"] == "Resolved"

    del_enq = client.delete(f"/api/admin/enquiries/{enq_id}", headers=sa_headers)
    assert del_enq.status_code == 200

    # 6. Super Admin vs Admin RBAC + Account lifecycle
    sub_email = f"artful.subadmin.{ts}@gmail.com"
    sub_pass = "SubAdmin@2026!"
    acc_res = client.post(
        "/api/admin/accounts",
        headers=sa_headers,
        json={
            "full_name": "Temporary Admin",
            "email": sub_email,
            "password": sub_pass,
            "role": "admin",
        },
    )
    assert acc_res.status_code == 201, acc_res.get_data(as_text=True)
    sub_id = acc_res.get_json()["account"]["id"]

    try:
        sub_token = _supabase_signin(sub_email, sub_pass)
        sub_headers = {"Authorization": f"Bearer {sub_token}"}

        # Regular Admin CAN view dashboard & events
        assert client.get("/api/admin/dashboard/stats", headers=sub_headers).status_code == 200
        assert client.get("/api/admin/events", headers=sub_headers).status_code == 200

        # Regular Admin CANNOT manage admin accounts (403)
        assert client.get("/api/admin/accounts", headers=sub_headers).status_code == 403
        assert (
            client.post(
                "/api/admin/accounts",
                headers=sub_headers,
                json={"full_name": "X", "email": "x@gmail.com", "password": "Password123", "role": "super_admin"},
            ).status_code
            == 403
        )

        # Deactivating admin revokes access (403)
        deact = client.patch(
            f"/api/admin/accounts/{sub_id}",
            headers=sa_headers,
            json={"is_active": False},
        )
        assert deact.status_code == 200
        assert client.get("/api/admin/dashboard/stats", headers=sub_headers).status_code == 403
    finally:
        client.delete(f"/api/admin/accounts/{sub_id}", headers=sa_headers)

    # 7. Activity logs recorded
    logs = client.get("/api/admin/activity-logs?limit=10", headers=sa_headers)
    assert logs.status_code == 200
    assert len(logs.get_json()["items"]) > 0

    # Clean up test-generated audit log rows from this test run
    row_check = fetch_one("SELECT COUNT(*)::int AS c FROM public.events WHERE id = %s", (event_id,))
    assert row_check["c"] == 0
