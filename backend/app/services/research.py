"""Research desk: answer any tech query with a freshly written, source-cited article.

Local articles are used when they match; the live web (HN search + Google News)
fills the gaps, so queries absent from the database still get a proper answer.
"""

import logging
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..ai.llm import generate, get_active_backend
from ..fetchers.websearch import search_web
from ..models import Article

logger = logging.getLogger("trendwatch.research")

_cache: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SECONDS = 30 * 60


def _local_matches(db: Session, query: str, limit: int = 6) -> list[dict]:
    since = datetime.now(timezone.utc) - timedelta(days=7)
    needle = query.lower()
    matches = [
        a for a in db.scalars(select(Article).where(Article.published_at >= since))
        if needle in a.title.lower() or needle in (a.ai_summary or "").lower()
    ]
    matches.sort(key=lambda a: a.score + a.comments, reverse=True)
    return [
        {
            "title": a.title,
            "url": a.url,
            "source": f"{a.source} (our index)",
            "snippet": a.ai_summary or "",
            "published": a.published_at,
            "score": a.score,
        }
        for a in matches[:limit]
    ]


def _fallback_article(query: str, sources: list[dict]) -> str:
    if not sources:
        return (
            f"## Nothing found for “{query}”\n\n"
            "Neither our index nor the live web search returned recent coverage. "
            "Try a different spelling or a broader term."
        )
    lines = [
        f"## What we found on “{query}”",
        "",
        "_The AI writer is offline, so here are the raw findings:_",
        "",
    ]
    for s in sources[:10]:
        date = s["published"].strftime("%b %d") if s.get("published") else ""
        lines.append(f"- [{s['title']}]({s['url']}) — {s['source']} {date}")
    return "\n".join(lines)


async def _write_article(query: str, sources: list[dict]) -> str | None:
    today = datetime.now(timezone.utc).strftime("%B %d, %Y")
    numbered = []
    for i, s in enumerate(sources, 1):
        date = s["published"].strftime("%Y-%m-%d") if s.get("published") else "undated"
        line = f"[{i}] ({s['source']}, {date}) {s['title']}"
        if s.get("snippet"):
            line += f" — {s['snippet'][:160]}"
        numbered.append(line)

    prompt = (
        f"Today is {today}. A reader asked our tech-news research desk about: \"{query}\".\n\n"
        "We just gathered these sources from the web:\n"
        + "\n".join(numbered)
        + "\n\nWrite a news briefing in markdown with exactly these sections:\n"
        "## <specific, factual headline about what's happening>\n"
        "(2-3 sentence lead in plain language)\n"
        "## What's happening\n"
        "(the main developments as bullets, each citing its source like [3])\n"
        "## Why it matters\n"
        "(2-3 sentences for developers and founders)\n"
        "## Bottom line\n"
        "(one sentence)\n\n"
        "Rules: only use facts from the sources; if coverage is thin or dated, say so "
        "honestly; no invented details; under 350 words; plain language."
    )
    return await generate(prompt, system="You are a careful tech news writer. Cite sources as [n].")


async def research(db: Session, query: str) -> dict:
    key = query.lower().strip()
    cached = _cache.get(key)
    if cached and time.time() - cached[0] < CACHE_TTL_SECONDS:
        return {**cached[1], "cached": True}

    local = _local_matches(db, query)
    try:
        web = await search_web(query)
    except Exception as exc:
        logger.warning("web search failed for %r: %s", query, exc)
        web = []

    seen = {s["title"].lower().strip() for s in local}
    sources = local + [w for w in web if w["title"].lower().strip() not in seen]
    sources = sources[:14]

    backend = await get_active_backend()
    article = await _write_article(query, sources) if backend and sources else None
    if article is None:
        article = _fallback_article(query, sources)
        generated_by = "rules"
    else:
        generated_by = backend[1]

    payload = {
        "query": query,
        "article": article,
        "generated_by": generated_by,
        "sources": [
            {
                "title": s["title"],
                "url": s["url"],
                "source": s["source"],
                "published": s.get("published"),
            }
            for s in sources
        ],
        "cached": False,
    }
    _cache[key] = (time.time(), payload)
    return payload
