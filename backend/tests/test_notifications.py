from backend.app import app
from backend.mailer import build_notification_content


def test_registration_notification_format():
    content = build_notification_content(
        "registration",
        {
            "registration_code": "REG-2026-0001",
            "event_title": "Silambam Intensive",
            "fullname": "Aarav Kumar",
            "dob": "2010-05-14",
            "age": 16,
            "gender": "Male",
            "mobile": "9876543210",
            "email": "aarav@example.com",
            "address": "12 Cathedral Road",
            "city": "Chennai",
            "state": "Tamil Nadu",
            "pincode": "600086",
            "edu_category": "School Student",
            "education_work": "PSBB Senior Secondary",
            "program": "Silambam",
            "batch": "Morning Weekend",
            "experience": "Beginner",
            "languages": "Tamil, English",
            "disability": "No",
            "emergency_name": "Meera Kumar",
            "emergency_relationship": "Mother",
            "emergency_phone": "9876500000",
            "parent_name": "Meera Kumar",
            "parent_relationship": "Mother",
            "parent_phone": "9876500000",
            "parent_email": "meera@example.com",
            "parent_signature": "Meera Kumar",
            "participant_sig_name": "Aarav Kumar",
            "participant_sig": "Aarav Kumar",
            "sig_date": "2026-12-25",
        },
    )

    assert "[ARTful Event Registration] Aarav Kumar — Silambam Intensive" == content["subject"]
    assert content["reply_to"] == "aarav@example.com"
    assert "APPLICANT PROFILE" in content["text"]
    assert "Registration ID: REG-2026-0001" in content["text"]
    assert "Minor Applicant: Yes" in content["text"]
    assert "Meera Kumar" in content["html"]


def test_enquiry_and_subscription_formats():
    enquiry = build_notification_content(
        "enquiry",
        {
            "fullname": "Divya Nair",
            "email": "divya@example.com",
            "phone": "9123456789",
            "city": "Chennai",
            "role": "Parent",
            "interests": "Bharatanatyam, Clay & Pottery",
            "contact_method": "Email",
            "enquiry": "Looking for Saturday beginner classes.",
        },
    )
    assert "[ARTful Enquiry] Divya Nair" in enquiry["subject"]
    assert "Looking for Saturday beginner classes." in enquiry["text"]

    sub = build_notification_content(
        "subscription",
        {"email": "reader@example.com", "source": "/about"},
    )
    assert sub["subject"] == "[ARTful Newsletter] New Subscriber — reader@example.com"
    assert "Submitted From Page: /about" in sub["text"]


def test_public_notify_endpoint_validation():
    app.config["TESTING"] = True
    with app.test_client() as client:
        bad_type = client.post(
            "/api/public/notify",
            json={"form_type": "unknown", "payload": {}},
        )
        assert bad_type.status_code == 400

        bad_payload = client.post(
            "/api/public/notify",
            json={"form_type": "enquiry", "payload": "invalid"},
        )
        assert bad_payload.status_code == 400

        ok_res = client.post(
            "/api/public/notify",
            json={
                "form_type": "subscription",
                "payload": {"email": "test@example.com", "source": "/"},
            },
        )
        assert ok_res.status_code == 200
        body = ok_res.get_json()
        assert body["sent"] is False
        assert body["reason"] == "smtp_not_configured"
