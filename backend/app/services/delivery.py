"""Deliver the daily digest to subscribed email addresses."""

import asyncio
import logging
import smtplib
from datetime import datetime, timedelta, timezone
from email.mime.text import MIMEText

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import SMTP_FROM, SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USER
from ..models import Subscription

logger = logging.getLogger("trendwatch.delivery")


def email_configured() -> bool:
    return bool(SMTP_HOST)


def _send_email_sync(to: str, subject: str, body: str) -> None:
    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = subject
    msg["From"] = SMTP_FROM
    msg["To"] = to
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=20) as server:
        server.starttls()
        if SMTP_USER:
            server.login(SMTP_USER, SMTP_PASSWORD)
        server.sendmail(SMTP_FROM, [to], msg.as_string())


async def deliver_to(sub: Subscription, digest_md: str) -> None:
    """Send one digest to one subscription. Raises on failure."""
    if not email_configured():
        raise RuntimeError("email delivery is not configured (SMTP_HOST is empty)")
    today = datetime.now(timezone.utc).strftime("%B %d, %Y")
    title = f"📡 TrendWatch AI — Daily Digest, {today}"
    await asyncio.to_thread(_send_email_sync, sub.target, title, digest_md)


async def deliver_due(db: Session, get_digest) -> int:
    """Send the daily digest to every subscription not served in the last 24h.

    `get_digest` is an async callable returning the digest markdown, so the
    (possibly slow) generation only happens when at least one send is due.
    """
    now = datetime.now(timezone.utc)
    due = []
    for sub in db.scalars(select(Subscription)):
        last = sub.last_sent_at
        if last is not None and last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
        if last is None or now - last > timedelta(hours=24):
            due.append(sub)
    if not due:
        return 0

    digest_md = await get_digest()
    sent = 0
    for sub in due:
        try:
            await deliver_to(sub, digest_md)
            sub.last_sent_at = now
            sent += 1
        except Exception as exc:
            logger.warning("delivery to subscription %s failed: %s", sub.id, exc)
    db.commit()
    logger.info("delivered digest to %d/%d due subscriptions", sent, len(due))
    return sent
