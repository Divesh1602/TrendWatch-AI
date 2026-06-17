"""One-line, specific 'what is actually happening' headlines for trending topics."""

import json
import logging
import re
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..ai.llm import generate
from ..models import Article

logger = logging.getLogger("trendwatch.headlines")

# topic -> (created_at_epoch, headline)
_cache: dict[str, tuple[float, str]] = {}
CACHE_TTL_SECONDS = 2 * 3600


def _top_titles_by_topic(db: Session, topics: list[str], per_topic: int = 3) -> dict[str, list[str]]:
    since = datetime.now(timezone.utc) - timedelta(hours=24)
    articles = list(db.scalars(select(Article).where(Article.published_at >= since)))
    articles.sort(key=lambda a: a.score + a.comments, reverse=True)

    result: dict[str, list[str]] = {t: [] for t in topics}
    for a in articles:
        for t in a.topics.split(","):
            if t in result and len(result[t]) < per_topic:
                result[t].append(a.title)
    return result


async def _generate_headlines(titles_by_topic: dict[str, list[str]]) -> dict[str, str]:
    blocks = []
    for topic, titles in titles_by_topic.items():
        joined = "\n".join(f"  - {t}" for t in titles)
        blocks.append(f"{topic}:\n{joined}")

    prompt = (
        "For each tech topic below, you get today's top headlines about it. Write ONE "
        "short phrase (max 12 words) saying what is ACTUALLY happening with that topic "
        "today — name the concrete event, product or controversy from the headlines. "
        "Never write generic filler like 'gaining traction' or 'in the news'.\n\n"
        + "\n\n".join(blocks)
        + '\n\nRespond with ONLY a JSON object mapping each topic to its phrase, e.g. '
        '{"ai": "AI agent goes rogue in Fedora, sparking control debate"}'
    )
    response = await generate(prompt, system="You write specific, factual news blurbs. Output only valid JSON.")
    if not response:
        return {}
    match = re.search(r"\{.*\}", response, re.DOTALL)
    if not match:
        return {}
    try:
        data = json.loads(match.group(0))
    except ValueError:
        logger.warning("could not parse headlines JSON")
        return {}
    return {
        topic: str(phrase).strip().rstrip(".")[:110]
        for topic, phrase in data.items()
        if isinstance(phrase, str) and topic in titles_by_topic and phrase.strip()
    }


def cached_headlines(topics: list[str]) -> dict[str, str]:
    """Whatever headlines are already cached — instant, never calls the LLM.
    Used on the request hot path so opening the app never waits on Groq."""
    return {t: _cache[t][1] for t in topics if _cache.get(t, (0, ""))[1]}


def headlines_stale(topics: list[str]) -> bool:
    """True if any topic is missing or past its TTL and should be regenerated."""
    now = time.time()
    return any(t not in _cache or now - _cache[t][0] > CACHE_TTL_SECONDS for t in topics)


async def topic_headlines(db: Session, topics: list[str]) -> dict[str, str]:
    """Headline per topic, generated in one LLM batch and cached for 2h.
    This is the slow path (may call the LLM) — run it in the background."""
    now = time.time()
    missing = [t for t in topics if t not in _cache or now - _cache[t][0] > CACHE_TTL_SECONDS]

    if missing:
        titles_by_topic = {t: v for t, v in _top_titles_by_topic(db, missing).items() if v}
        generated = await _generate_headlines(titles_by_topic) if titles_by_topic else {}
        for topic in missing:
            headline = generated.get(topic)
            if not headline:
                # Fallback: the topic's biggest headline is still specific
                titles = titles_by_topic.get(topic, [])
                headline = (titles[0][:110] if titles else "")
            _cache[topic] = (now, headline)

    return {t: _cache[t][1] for t in topics if _cache.get(t, (0, ""))[1]}
