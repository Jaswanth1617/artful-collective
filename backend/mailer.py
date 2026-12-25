from datetime import datetime, timezone
from email.message import EmailMessage
from html import escape
import smtplib
from backend.config import Config


def is_smtp_configured() -> bool:
    """Return True when server-side SMTP credentials are configured."""
    return bool(Config.SMTP_HOST and Config.SMTP_USER and Config.SMTP_PASSWORD)


def _val(value, fallback="Not provided"):
    if value is None:
        return fallback
    text = str(value).strip()
    return text if text else fallback


def _is_minor(payload: dict) -> bool:
    try:
        age_val = payload.get("age")
        return age_val not in (None, "") and int(age_val) < 18
    except (TypeError, ValueError):
        return False


def _timestamp_label() -> str:
    return datetime.now(timezone.utc).astimezone().strftime("%d %b %Y, %I:%M %p %Z")


def _format_sections_text(title: str, subtitle: str, sections: list[tuple[str, list[tuple[str, str]]]]) -> str:
    lines = [
        title,
        subtitle,
        "=" * 56,
        "",
    ]
    for heading, rows in sections:
        lines.append(heading.upper())
        lines.append("-" * len(heading))
        for label, value in rows:
            lines.append(f"{label}: {_val(value)}")
        lines.append("")
    lines.append(f"Submitted At: {_timestamp_label()}")
    return "\n".join(lines).strip()


def _format_sections_html(title: str, subtitle: str, sections: list[tuple[str, list[tuple[str, str]]]]) -> str:
    section_blocks = []
    for heading, rows in sections:
        row_html = "".join(
            f"""
            <tr>
              <td style="padding:7px 10px;border-bottom:1px solid #eef0f6;width:36%;color:#525866;font-size:13px;vertical-align:top;font-weight:600;">{escape(label)}</td>
              <td style="padding:7px 10px;border-bottom:1px solid #eef0f6;color:#12172a;font-size:13px;vertical-align:top;white-space:pre-line;">{escape(_val(value))}</td>
            </tr>
            """
            for label, value in rows
        )
        section_blocks.append(
            f"""
            <div style="margin-top:20px;">
              <h3 style="margin:0 0 8px 0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0f1d5c;">{escape(heading)}</h3>
              <table style="width:100%;border-collapse:collapse;border:1px solid #e6e9f2;border-radius:8px;background:#ffffff;">
                {row_html}
              </table>
            </div>
            """
        )

    return f"""<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f7f5f0;font-family:Arial,Helvetica,sans-serif;color:#12172a;">
    <div style="max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #e6e2d8;border-radius:12px;overflow:hidden;">
      <div style="background:#0f1d5c;color:#ffffff;padding:20px 24px;">
        <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;opacity:0.85;">ARTful Collective</div>
        <h2 style="margin:6px 0 4px 0;font-size:20px;font-weight:600;">{escape(title)}</h2>
        <div style="font-size:13px;opacity:0.9;">{escape(subtitle)}</div>
      </div>
      <div style="padding:20px 24px;">
        {''.join(section_blocks)}
        <p style="margin:20px 0 0 0;font-size:12px;color:#646a78;">Submitted At: {escape(_timestamp_label())}</p>
      </div>
    </div>
  </body>
</html>"""


def build_notification_content(form_type: str, payload: dict) -> dict:
    """Build formatted subject, plain-text, and HTML body for any public form submission."""
    if form_type == "registration":
        fullname = _val(payload.get("fullname"), "Applicant")
        program = _val(payload.get("program"), "General Practice")
        event_title = payload.get("event_title")
        reg_code = payload.get("registration_code")

        subject = f"[ARTful Application] {fullname} — {program}"
        if event_title:
            subject = f"[ARTful Event Registration] {fullname} — {event_title}"

        sections = []
        if event_title or reg_code:
            sections.append(
                (
                    "Application Reference",
                    [
                        ("Registration ID", reg_code or "Assigned in Supabase"),
                        ("Applied Event", event_title or "General Program Application"),
                        ("Event Date", payload.get("event_date") or "—"),
                        ("Event Venue", payload.get("event_venue") or "—"),
                    ],
                )
            )

        sections.extend(
            [
                (
                    "Applicant Profile",
                    [
                        ("Full Name", payload.get("fullname")),
                        ("Preferred Name", payload.get("preferred_name") or "None"),
                        ("Date of Birth", payload.get("dob")),
                        ("Age", payload.get("age")),
                        ("Gender", payload.get("gender")),
                        ("Photograph File", payload.get("photograph_name") or "Not uploaded"),
                    ],
                ),
                (
                    "Contact & Residential Address",
                    [
                        ("Mobile Number", payload.get("mobile")),
                        ("Email Address", payload.get("email")),
                        ("Street Address", payload.get("address")),
                        ("City", payload.get("city")),
                        ("State", payload.get("state")),
                        ("Pincode", payload.get("pincode")),
                    ],
                ),
                (
                    "Education & Profession",
                    [
                        ("Category", payload.get("edu_category")),
                        ("Institution / Workplace", payload.get("education_work")),
                        ("Class / Department / Course", payload.get("department_course") or "None"),
                    ],
                ),
                (
                    "Programme & Practice Preferences",
                    [
                        ("Selected Artforms", payload.get("program")),
                        ("Preferred Batch / Duration", payload.get("batch")),
                        ("Previous Experience", payload.get("experience")),
                        ("Experience Details", payload.get("experience_details") or "None"),
                        ("Languages Spoken", payload.get("languages")),
                    ],
                ),
                (
                    "Accessibility & Health Information",
                    [
                        ("Person with Disability", payload.get("disability")),
                        ("Disability Details", payload.get("disability_type") or "None"),
                        ("Accessibility Support", payload.get("accessibility_support") or "None"),
                        ("Health Conditions", payload.get("health_conditions") or "None"),
                        ("Allergies", payload.get("health_allergies") or "None"),
                        ("Past / Current Injuries", payload.get("health_injuries") or "None"),
                        ("Emergency Medication", payload.get("health_meds") or "None"),
                    ],
                ),
                (
                    "Emergency Contact",
                    [
                        ("Contact Name", payload.get("emergency_name")),
                        ("Relationship", payload.get("emergency_relationship")),
                        ("Primary Phone", payload.get("emergency_phone")),
                        ("Alternate Phone", payload.get("emergency_alt_phone") or "None"),
                    ],
                ),
                (
                    "Interests, Goals & Referral",
                    [
                        ("Areas of Interest", payload.get("interests") or "None"),
                        ("Learning Goals", payload.get("goals") or "None"),
                        ("How They Heard About Us", payload.get("referral") or "None"),
                    ],
                ),
                (
                    "Guardian Consent (If Under 18)",
                    [
                        ("Minor Applicant", "Yes" if _is_minor(payload) else "No"),
                        ("Parent / Guardian Name", payload.get("parent_name") or "N/A"),
                        ("Relationship", payload.get("parent_relationship") or "N/A"),
                        ("Guardian Phone", payload.get("parent_phone") or "N/A"),
                        ("Guardian Email", payload.get("parent_email") or "N/A"),
                        ("Guardian Signature", payload.get("parent_signature") or "N/A"),
                    ],
                ),
                (
                    "Declaration & Digital Signature",
                    [
                        ("Consents Accepted", payload.get("consents") or "Accepted"),
                        ("Participant Signatory Name", payload.get("participant_sig_name")),
                        ("Digital Signature", payload.get("participant_sig")),
                        ("Signature Date", payload.get("sig_date")),
                    ],
                ),
            ]
        )

        title = "New Program Application"
        subtitle = f"{fullname} submitted an application for {program}"
        reply_to = (payload.get("email") or "").strip()

    elif form_type == "enquiry":
        fullname = _val(payload.get("fullname"), "Visitor")
        subject_line = _val(payload.get("subject") or payload.get("role"), "General Enquiry")
        subject = f"[ARTful Enquiry] {fullname} — {subject_line}"

        sections = [
            (
                "Contact Information",
                [
                    ("Enquiry ID", payload.get("enquiry_code") or "Saved in Supabase"),
                    ("Full Name", payload.get("fullname")),
                    ("Email Address", payload.get("email")),
                    ("Phone Number", payload.get("phone")),
                    ("City / Location", payload.get("city")),
                ],
            ),
            (
                "Profile & Preferences",
                [
                    ("Role", payload.get("role")),
                    ("Areas of Interest", payload.get("interests")),
                    ("Preferred Contact Method", payload.get("contact_method")),
                ],
            ),
            (
                "Enquiry Details",
                [
                    ("Subject", subject_line),
                    ("Message", payload.get("enquiry")),
                ],
            ),
        ]

        title = "New Contact Enquiry"
        subtitle = f"Enquiry received from {fullname}"
        reply_to = (payload.get("email") or "").strip()

    elif form_type == "subscription":
        subscriber_email = _val(payload.get("email"), "Unknown")
        subject = f"[ARTful Newsletter] New Subscriber — {subscriber_email}"
        sections = [
            (
                "Newsletter Subscription",
                [
                    ("Subscriber Email", subscriber_email),
                    ("Submitted From Page", payload.get("source") or "/"),
                ],
            )
        ]
        title = "New Studio Newsletter Subscription"
        subtitle = f"{subscriber_email} subscribed to ARTful Collective updates"
        reply_to = subscriber_email if "@" in subscriber_email else ""

    else:
        raise ValueError(f"Unsupported notification form_type: {form_type}")

    return {
        "subject": subject,
        "reply_to": reply_to,
        "text": _format_sections_text(title, subtitle, sections),
        "html": _format_sections_html(title, subtitle, sections),
    }


def send_notification_email(form_type: str, payload: dict) -> dict:
    """Send a formatted notification email via SMTP when configured."""
    if not is_smtp_configured():
        return {"sent": False, "reason": "smtp_not_configured"}

    content = build_notification_content(form_type, payload)
    recipient = Config.ADMIN_NOTIFICATION_EMAIL

    msg = EmailMessage()
    msg["Subject"] = content["subject"]
    msg["From"] = f"ARTful Collective <{Config.SMTP_FROM_EMAIL}>"
    msg["To"] = recipient
    if content["reply_to"]:
        msg["Reply-To"] = content["reply_to"]

    msg.set_content(content["text"])
    msg.add_alternative(content["html"], subtype="html")

    if Config.SMTP_PORT == 465:
        with smtplib.SMTP_SSL(Config.SMTP_HOST, Config.SMTP_PORT, timeout=15) as server:
            server.login(Config.SMTP_USER, Config.SMTP_PASSWORD)
            server.send_message(msg)
    else:
        with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT, timeout=15) as server:
            if Config.SMTP_USE_TLS:
                server.starttls()
            server.login(Config.SMTP_USER, Config.SMTP_PASSWORD)
            server.send_message(msg)

    return {"sent": True, "provider": "smtp", "recipient": recipient}
