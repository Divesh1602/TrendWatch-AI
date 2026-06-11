import asyncio
import time
from datetime import datetime, timezone

import feedparser
import httpx

from ..config import RSS_FEEDS, RSS_LIMIT, USER_AGENT


def _entry_date(entry) -> datetime:
    for attr in ("published_parsed", "updated_parsed"):
        parsed = getattr(entry, attr, None)
        if parsed:
            return datetime.fromtimestamp(time.mktime(parsed), tz=timezone.utc)
    return datetime.now(timezone.utc)


async def _fetch_feed(client: httpx.AsyncClient, source: str, url: str) -> list[dict]:
    resp = await client.get(url, follow_redirects=True)
    resp.raise_for_status()
    feed = feedparser.parse(resp.text)

    articles = []
    for entry in feed.entries[:RSS_LIMIT]:
        link = getattr(entry, "link", "")
        title = getattr(entry, "title", "")
        if not title:
            continue
        summary = getattr(entry, "summary", "") or ""
        # Strip HTML tags crudely; feeds embed markup in summaries
        while "<" in summary and ">" in summary:
            start = summary.find("<")
            end = summary.find(">", start)
            if end == -1:
                break
            summary = summary[:start] + summary[end + 1:]
        if source == "producthunt":
            # PH summaries are "<tagline>\nDiscussion | Link" boilerplate — keep the tagline
            summary = next((l.strip() for l in summary.splitlines() if l.strip()), "")
        articles.append(
            {
                "source": source,
                "external_id": getattr(entry, "id", link) or link,
                "title": title,
                "url": link,
                "summary": summary.strip()[:500],
                "score": 0,
                "comments": 0,
                "published_at": _entry_date(entry),
            }
        )
    return articles


async def fetch_rss_feeds() -> list[dict]:
    async with httpx.AsyncClient(timeout=20, headers={"User-Agent": USER_AGENT}) as client:
        results = await asyncio.gather(
            *[_fetch_feed(client, source, url) for source, url in RSS_FEEDS.items()],
            return_exceptions=True,
        )
    articles: list[dict] = []
    for result in results:
        if not isinstance(result, Exception):
            articles.extend(result)
    return articles
