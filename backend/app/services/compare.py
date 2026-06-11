"""Head-to-head comparison of two tracked technologies."""

import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..ai.llm import generate, get_active_backend
from ..models import Article
from .trends import compute_trends, topic_history

_cache: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SECONDS = 3 * 3600


def _stats_for(db: Session, topic: str, trends: dict[str, dict]) -> dict:
    t = trends.get(topic)
    return {
        "topic": topic,
        "mentions": t["mentions"] if t else 0,
        "previous_mentions": t["previous_mentions"] if t else 0,
        "growth": t["growth"] if t else 0.0,
        "sentiment": t["sentiment"] if t else 0.0,
        "status": t["status"] if t else "quiet",
    }


def _headlines_for(db: Session, topic: str, limit: int = 3) -> list[str]:
    since = datetime.now(timezone.utc) - timedelta(hours=48)
    articles = [
        a for a in db.scalars(select(Article).where(Article.published_at >= since))
        if topic in a.topics.split(",")
    ]
    articles.sort(key=lambda a: a.score + a.comments, reverse=True)
    return [a.title for a in articles[:limit]]


async def compare_topics(db: Session, a: str, b: str) -> dict:
    key = "|".join(sorted([a.lower(), b.lower()]))
    cached = _cache.get(key)
    if cached and time.time() - cached[0] < CACHE_TTL_SECONDS:
        result = cached[1]
        # keep the requested display order even on cache hits
        if result["a"]["topic"] != a:
            result = {**result, "a": result["b"], "b": result["a"],
                      "history_a": result["history_b"], "history_b": result["history_a"]}
        return {**result, "cached": True}

    trends = {t["topic"]: t for t in compute_trends(db, min_mentions=1)}
    stats_a, stats_b = _stats_for(db, a, trends), _stats_for(db, b, trends)
    heads_a, heads_b = _headlines_for(db, a), _headlines_for(db, b)

    def block(s, heads):
        lines = [
            f"{s['topic']}: {s['mentions']} mentions/24h (prev {s['previous_mentions']}), "
            f"growth {s['growth']:+.0%}, sentiment {s['sentiment']:+.2f}, status {s['status']}"
        ]
        lines += [f"  - {h}" for h in heads]
        return "\n".join(lines)

    prompt = (
        f"Compare the current momentum of two technologies based on today's tech-news signals.\n\n"
        f"{block(stats_a, heads_a)}\n\n{block(stats_b, heads_b)}\n\n"
        "Write a short markdown verdict:\n"
        "## Verdict\n(2-3 sentences: who has more momentum right now and why, citing the signals)\n"
        "## Watch out for\n(one sentence per technology: the main risk or open question)\n\n"
        "Be honest if both are quiet or the data is thin. Under 150 words."
    )
    response = await generate(prompt, system="You are a fair, evidence-based tech analyst.")
    backend = await get_active_backend()
    if response:
        verdict, generated_by = response, (backend[1] if backend else "llm")
    else:
        winner = stats_a if (stats_a["mentions"], stats_a["growth"]) >= (stats_b["mentions"], stats_b["growth"]) else stats_b
        verdict = (
            f"## Verdict\n**{winner['topic']}** currently has more buzz "
            f"({winner['mentions']} mentions vs "
            f"{(stats_b if winner is stats_a else stats_a)['mentions']}). "
            "_AI writer offline — based on raw counts only._"
        )
        generated_by = "rules"

    payload = {
        "a": stats_a,
        "b": stats_b,
        "history_a": topic_history(db, a, days=7),
        "history_b": topic_history(db, b, days=7),
        "verdict": verdict,
        "generated_by": generated_by,
        "cached": False,
    }
    _cache[key] = (time.time(), payload)
    return payload
