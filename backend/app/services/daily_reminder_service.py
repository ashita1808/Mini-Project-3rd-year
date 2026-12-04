"""Email delivery and daily reminder scheduling helpers."""

import logging
import smtplib
import ssl
from datetime import date, datetime, time, timedelta, timezone
from email.message import EmailMessage
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.models import CheckIn, Patient, ReminderDelivery, ReminderPreference

logger = logging.getLogger(__name__)
RETRY_DELAY = timedelta(hours=1)


def email_delivery_configured() -> bool:
    credentials_are_valid = bool(settings.SMTP_USERNAME) == bool(settings.SMTP_PASSWORD)
    tls_configuration_is_valid = not (
        settings.SMTP_USE_TLS and settings.SMTP_USE_SSL
    )
    credentials_are_encrypted = not settings.SMTP_USERNAME or (
        settings.SMTP_USE_TLS or settings.SMTP_USE_SSL
    )
    return bool(
        settings.SMTP_HOST
        and settings.SMTP_FROM_EMAIL
        and credentials_are_valid
        and tls_configuration_is_valid
        and credentials_are_encrypted
    )


def send_daily_reminder(recipient: str, patient_name: str) -> None:
    """Send a generic email linking the patient to today's check-in."""
    if not email_delivery_configured():
        raise RuntimeError(
            "Email reminders require a valid SMTP host/sender, both or neither "
            "SMTP credentials, and a secure connection when authenticating."
        )

    message = EmailMessage()
    message["Subject"] = "Your daily CareBridge check-in"
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = recipient
    message.set_content(
        f"Hello {patient_name},\n\n"
        "It's time for your daily check-in. Sign in to CareBridge to share "
        "how you are feeling today:\n"
        f"{settings.FRONTEND_URL}/patient/checkin\n"
    )

    smtp_class = smtplib.SMTP_SSL if settings.SMTP_USE_SSL else smtplib.SMTP
    smtp_options = {"context": ssl.create_default_context()} if settings.SMTP_USE_SSL else {}
    with smtp_class(
        settings.SMTP_HOST,
        settings.SMTP_PORT,
        timeout=20,
        **smtp_options,
    ) as server:
        if settings.SMTP_USE_TLS:
            server.starttls(context=ssl.create_default_context())
        if settings.SMTP_USERNAME:
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        refused = server.send_message(message)
        if refused:
            raise smtplib.SMTPRecipientsRefused(refused)


def _utc_day_bounds(local_date: date, tz: ZoneInfo) -> tuple[datetime, datetime]:
    local_start = datetime.combine(local_date, time.min, tzinfo=tz)
    local_end = datetime.combine(local_date + timedelta(days=1), time.min, tzinfo=tz)
    return (
        local_start.astimezone(timezone.utc).replace(tzinfo=None),
        local_end.astimezone(timezone.utc).replace(tzinfo=None),
    )


def send_due_daily_reminders(
    db: Session,
    now: datetime | None = None,
) -> int:
    """Send reminders due now, skipping completed check-ins and sent duplicates."""
    now_utc = now or datetime.now(timezone.utc)
    if now_utc.tzinfo is None:
        raise ValueError("The scheduler time must include a timezone.")
    now_utc = now_utc.astimezone(timezone.utc)
    sender = send_daily_reminder
    attempted = 0

    preferences = (
        db.query(ReminderPreference)
        .options(
            joinedload(ReminderPreference.patient).joinedload(Patient.user)
        )
        .filter(ReminderPreference.enabled.is_(True))
        .all()
    )

    for preference in preferences:
        patient = preference.patient
        user = patient.user if patient else None
        if user is None:
            continue

        patient_timezone = ZoneInfo(preference.timezone)
        local_now = now_utc.astimezone(patient_timezone)
        if local_now.strftime("%H:%M") < preference.reminder_time:
            continue

        utc_start, utc_end = _utc_day_bounds(local_now.date(), patient_timezone)
        completed_today = (
            db.query(CheckIn.id)
            .filter(
                CheckIn.patient_id == patient.id,
                CheckIn.submitted_at >= utc_start,
                CheckIn.submitted_at < utc_end,
            )
            .first()
        )
        if completed_today:
            continue

        delivery = (
            db.query(ReminderDelivery)
            .filter(
                ReminderDelivery.patient_id == patient.id,
                ReminderDelivery.reminder_date == local_now.date(),
            )
            .first()
        )
        if delivery and delivery.status == "sent":
            continue
        if delivery and delivery.last_attempt_at:
            last_attempt = delivery.last_attempt_at
            if last_attempt.tzinfo is None:
                last_attempt = last_attempt.replace(tzinfo=timezone.utc)
            if now_utc - last_attempt < RETRY_DELAY:
                continue

        if delivery is None:
            delivery = ReminderDelivery(
                patient_id=patient.id,
                reminder_date=local_now.date(),
                status="pending",
                attempts=0,
            )
            db.add(delivery)

        delivery.status = "pending"
        delivery.attempts += 1
        delivery.last_attempt_at = now_utc
        delivery.error = None
        db.commit()

        try:
            sender(user.email, patient.name)
        except (OSError, RuntimeError, smtplib.SMTPException, ValueError) as exc:
            delivery.status = "failed"
            delivery.error = str(exc)[:500]
            db.commit()
            logger.exception(
                "Daily reminder failed for patient_id=%s on %s",
                patient.id,
                local_now.date(),
            )
            attempted += 1
            continue

        delivery.status = "sent"
        delivery.sent_at = now_utc
        db.commit()
        attempted += 1

    return attempted
