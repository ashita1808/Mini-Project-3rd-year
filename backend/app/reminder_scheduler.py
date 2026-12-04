"""Run the standalone daily check-in email reminder worker."""

import argparse
import logging

from apscheduler.schedulers.blocking import BlockingScheduler

from app.database import SessionLocal, init_db
from app.services.daily_reminder_service import (
    email_delivery_configured,
    send_due_daily_reminders,
)


def run_reminder_job() -> None:
    with SessionLocal() as db:
        attempted = send_due_daily_reminders(db)
    if attempted:
        logging.info("Processed %s due daily reminder(s).", attempted)


def main() -> None:
    parser = argparse.ArgumentParser(description="CareBridge daily reminder worker")
    parser.add_argument(
        "--run-once",
        action="store_true",
        help="Check for due reminders once and exit.",
    )
    args = parser.parse_args()

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    init_db()
    if not email_delivery_configured():
        raise RuntimeError(
            "Email reminders are not configured correctly. Set SMTP_HOST and "
            "SMTP_FROM_EMAIL in backend/.env, configure both or neither SMTP "
            "credentials, and use TLS when authenticating."
        )

    if args.run_once:
        run_reminder_job()
        return

    scheduler = BlockingScheduler(timezone="UTC")
    scheduler.add_job(
        run_reminder_job,
        trigger="cron",
        minute="*",
        id="daily-check-in-reminders",
        max_instances=1,
        coalesce=True,
    )
    logging.info("Daily reminder worker started.")
    scheduler.start()


if __name__ == "__main__":
    main()
