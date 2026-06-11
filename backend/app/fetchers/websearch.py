"""Live web search for the research desk — used when the local DB isn't enough."""

import asyncio
import time
from datetime import datetime, timezone
from urllib.parse import quote

import feedparser
import httpx

from ..config import USER_AGENT


def _ts(parsed) -> datetime | None:
    try:
        return datetime.fromtimestamp(time.mktime(parsed), tz=timezone.utc)
    except (TypeError, ValueError, OverflowError):
        return None


async def _search_hackernews(client: httpx.AsyncClient, query: str) -> list[dict]:
    resp = await client.get(
        "https://hn.algolia.com/api/v1/search",
        params={"query": query, "tags": "story", "hitsPerPage": 10},
    )
    resp.raise_for_status()
    results = []
    for hit in resp.json().get("hits", []):
        title = hit.get("title")
        if not title:
            continue
        results.append(
            {
                "title": title,
                "url": hit.get("url") or f"https://news.ycombinator.com/item?id={hit['objectID']}",
                "source": "hackernews",
                "snippet": "",
                "published": datetime.fromtimestamp(hit.get("created_at_i", 0), tz=timezone.utc),
                "score": hit.get("points") or 0,
            }
        )
    return results


async def _search_google_news(client: httpx.AsyncClient, query: str) -> list[dict]:
    url = f"https://news.google.com/rss/search?q={quote(query)}&hl=en-US&gl=US&ceid=US:en"
    resp = await client.get(url, follow_redirects=True)
    resp.raise_for_status()
    feed = feedparser.parse(resp.text)
    results = []
    for entry in feed.entries[:12]:
        title = getattr(entry, "title", "")
        if not title:
            continue
        source = "google news"
        if hasattr(entry, "source") and getattr(entry.source, "title", None):
            source = entry.source.title
        results.append(
            {
                "title": title,
                "url": getattr(entry, "link", ""),
                "source": source,
                "snippet": "",
                "published": _ts(getattr(entry, "published_parsed", None)),
                "score": 0,
            }
        )
    return results


async def search_web(query: str) -> list[dict]:
    """Search HN + Google News concurrently; merged, deduped, newest first."""
    async with httpx.AsyncClient(timeout=15, headers={"User-Agent": USER_AGENT}) as client:
        outcomes = await asyncio.gather(
            _search_hackernews(client, query),
            _search_google_news(client, query),
            return_exceptions=True,
        )
    merged: list[dict] = []
    seen: set[str] = set()
    for outcome in outcomes:
        if isinstance(outcome, Exception):
            continue
        for item in outcome:
            key = item["title"].lower().strip()
            if key in seen:
                continue
            seen.add(key)
            merged.append(item)

    epoch = datetime.fromtimestamp(0, tz=timezone.utc)
    merged.sort(key=lambda x: (x["published"] or epoch, x["score"]), reverse=True)
    return merged[:15]
