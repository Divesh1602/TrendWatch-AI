"""AI-written explanations of WHY a topic's metrics are high or low."""

import json
import logging
import re
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..ai.llm import generate, get_active_backend
from ..models import Article
from .trends import compute_trends

logger = logging.getLogger("trendwatch.insights")

# topic -> (created_at_epoch, payload). Regenerated after TTL or on restart.
_cache: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SECONDS = 3 * 3600


def _mood_word(sentiment: float) -> str:
    if sentiment > 0.25:
        return "clearly positive"
    if sentiment > 0.05:
        return "mildly positive"
    if sentiment < -0.25:
        return "clearly negative"
    if sentiment < -0.05:
        return "somewhat wary"
    return "neutral"


def _fallback_reason(trend: dict, drivers: list[Article]) -> tuple[str, str]:
    """Template explanation when no LLM is reachable."""
    direction = (
        "jumped" if trend["growth"] > 0.5 else
        "grown" if trend["growth"] > 0.05 else
        "dropped" if trend["growth"] < -0.05 else
        "stayed flat"
    )
    reason = (
        f"Mentions have {direction}: {trend['mentions']} today versus "
        f"{trend['previous_mentions']} yesterday, and the tone of coverage is "
        f"{_mood_word(trend['sentiment'])}."
    )
    if drivers:
        reason += f" The biggest story right now: “{drivers[0].title}”."
    takeaway = "Open the stories below to judge the details for yourself."
    return reason, takeaway


async def _llm_reason(topic: str, trend: dict, drivers: list[Article]) -> tuple[str, str] | None:
    headlines = "\n".join(
        f"- [{a.source}] {a.title} (score {a.score}, sentiment {a.sentiment:+.1f})"
        for a in drivers
    )
    prompt = (
        f"Topic: {topic}\n"
        f"Mentions in the last 24h: {trend['mentions']} (previous 24h: {trend['previous_mentions']})\n"
        f"Coverage tone: {_mood_word(trend['sentiment'])} ({trend['sentiment']:+.2f})\n"
        f"Status: {trend['status']}\n\n"
        f"Headlines driving these numbers:\n{headlines}\n\n"
        "Explain to a developer WHY this topic's buzz is up/down/steady, referring to the "
        "actual events in the headlines (not just the numbers). Then give one practical "
        "takeaway.\n\n"
        'Respond with ONLY JSON: {"reason": "<2-3 plain sentences>", '
        '"takeaway": "<one sentence, practical>"}'
    )
    response = await generate(prompt, system="You are a sharp tech analyst. Output only valid JSON.")
    if not response:
        return None
    match = re.search(r"\{.*\}", response, re.DOTALL)
    if not match:
        return None
    try:
        data = json.loads(match.group(0))
        return str(data["reason"]).strip(), str(data.get("takeaway", "")).strip()
    except (ValueError, KeyError):
        logger.warning("could not parse insight JSON for %s", topic)
        return None


async def topic_insight(db: Session, topic: str) -> dict:
    cached = _cache.get(topic)
    if cached and time.time() - cached[0] < CACHE_TTL_SECONDS:
        return cached[1]

    trend = next(
        (t for t in compute_trends(db, min_mentions=1) if t["topic"] == topic),
        None,
    )

    since = datetime.now(timezone.utc) - timedelta(hours=48)
    articles = [
        a for a in db.scalars(select(Article).where(Article.published_at >= since))
        if topic in a.topics.split(",")
    ]
    articles.sort(key=lambda a: a.score + a.comments, reverse=True)
    drivers = articles[:6]

    if trend is None:
        payload = {
            "topic": topic,
            "status": "quiet",
            "mentions": 0,
            "previous_mentions": 0,
            "growth": 0.0,
            "sentiment": 0.0,
            "reason": f"Nobody is writing about {topic} right now — no mentions in the last 24 hours across our sources.",
            "takeaway": "Quiet isn't bad news; it just means no notable stories today.",
            "drivers": [],
            "generated_by": "rules",
        }
        _cache[topic] = (time.time(), payload)
        return payload

    backend = await get_active_backend()
    result = await _llm_reason(topic, trend, drivers) if backend and drivers else None
    if result is None:
        reason, takeaway = _fallback_reason(trend, drivers)
        generated_by = "rules"
    else:
        reason, takeaway = result
        generated_by = backend[1]

    payload = {
        "topic": topic,
        "status": trend["status"],
        "mentions": trend["mentions"],
        "previous_mentions": trend["previous_mentions"],
        "growth": trend["growth"],
        "sentiment": trend["sentiment"],
        "reason": reason,
        "takeaway": takeaway,
        "drivers": [
            {
                "title": a.title,
                "url": a.url,
                "source": a.source,
                "score": a.score,
                "sentiment": a.sentiment,
                "ai_summary": a.ai_summary,
            }
            for a in drivers
        ],
        "generated_by": generated_by,
    }
    _cache[topic] = (time.time(), payload)
    return payload
