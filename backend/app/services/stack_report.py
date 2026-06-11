"""AI health report for the user's tracked tech stack."""

import logging
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..ai.llm import generate, get_active_backend
from ..models import Article, Discovery
from .trends import compute_trends

logger = logging.getLogger("trendwatch.stack_report")

_cache: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SECONDS = 3 * 3600


def _topic_lines(db: Session, topics: list[str], trends: dict[str, dict]) -> list[str]:
    since = datetime.now(timezone.utc) - timedelta(hours=48)
    articles = list(db.scalars(select(Article).where(Article.published_at >= since)))
    articles.sort(key=lambda a: a.score + a.comments, reverse=True)

    lines = []
    for topic in topics:
        t = trends.get(topic)
        if t:
            stat = (
                f"{t['mentions']} mentions/24h (prev {t['previous_mentions']}), "
                f"status {t['status']}, sentiment {t['sentiment']:+.2f}"
            )
        else:
            stat = "no mentions in the last 24h (quiet)"
        heads = [a.title for a in articles if topic in a.topics.split(",")][:2]
        lines.append(f"- {topic}: {stat}" + (f"; recent: {' | '.join(heads)}" if heads else ""))
    return lines


def _fallback_report(topics: list[str], trends: dict[str, dict]) -> str:
    lines = ["## Stack health (automated)", ""]
    for topic in topics:
        t = trends.get(topic)
        if not t:
            lines.append(f"- **{topic}** — quiet, no recent coverage.")
        else:
            lines.append(
                f"- **{topic}** — {t['status']}, {t['mentions']} mentions "
                f"({t['growth']:+.0%} vs yesterday), sentiment {t['sentiment']:+.2f}."
            )
    lines += ["", "_AI writer offline — showing raw signals only._"]
    return "\n".join(lines)


async def stack_report(db: Session, topics: list[str]) -> dict:
    key = ",".join(sorted(topics))
    cached = _cache.get(key)
    if cached and time.time() - cached[0] < CACHE_TTL_SECONDS:
        return {**cached[1], "cached": True}

    trends = {t["topic"]: t for t in compute_trends(db, min_mentions=1)}
    stack_lines = _topic_lines(db, topics, trends)
    rising = [
        f"- {t['topic']}: {t['mentions']} mentions, growth {t['growth']:+.0%}, status {t['status']}"
        for t in trends.values()
        if t["topic"] not in topics and t["status"] in ("hot", "rising")
    ][:6]
    discoveries = [
        f"- {d.name} ({d.category}): {d.description}"
        for d in db.scalars(select(Discovery).order_by(Discovery.first_seen.desc()).limit(5))
    ]

    prompt = (
        "You are a tech-stack analyst. A developer tracks these technologies — here are "
        "today's signals from tech news:\n\n"
        "THEIR STACK:\n" + "\n".join(stack_lines) + "\n\n"
        "RISING ELSEWHERE (not in their stack):\n" + ("\n".join(rising) or "- nothing notable") + "\n\n"
        "JUST LAUNCHED:\n" + ("\n".join(discoveries) or "- nothing notable") + "\n\n"
        "Write a markdown report:\n"
        "## Stack health report\n"
        "(one-paragraph overall verdict)\n"
        "### Technology-by-technology\n"
        "(one bullet per tracked tech: grade A-F, trend direction, and why — cite the signals)\n"
        "### Watch list\n"
        "(2-3 rising techs or fresh launches relevant to this stack and why they matter)\n"
        "### Recommendation\n"
        "(2-3 sentences, practical)\n\n"
        "Be honest: quiet topics get a neutral note, not invented drama. Under 350 words."
    )
    response = await generate(prompt, system="You are a candid, practical tech analyst.")
    backend = await get_active_backend()
    if response:
        report, generated_by = response, (backend[1] if backend else "llm")
    else:
        report, generated_by = _fallback_report(topics, trends), "rules"

    payload = {"topics": topics, "report": report, "generated_by": generated_by, "cached": False}
    _cache[key] = (time.time(), payload)
    return payload
