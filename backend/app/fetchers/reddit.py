import asyncio
import time
from datetime import datetime, timezone

import feedparser
import httpx

from ..config import REDDIT_SUBREDDITS, USER_AGENT

# Reddit blocks its public JSON API for non-browser clients, but the RSS
# feeds remain open. RSS carries no score/comment counts, so those stay 0.


def _entry_date(entry) -> datetime:
    parsed = getattr(entry, "updated_parsed", None) or getattr(entry, "published_parsed", None)
    if parsed:
        return datetime.fromtimestamp(time.mktime(parsed), tz=timezone.utc)
    return datetime.now(timezone.utc)


async def _fetch_subreddit(client: httpx.AsyncClient, subreddit: str) -> list[dict]:
    resp = await client.get(f"https://www.reddit.com/r/{subreddit}/hot.rss", params={"limit": 10})
    resp.raise_for_status()
    feed = feedparser.parse(resp.text)

    articles = []
    for entry in feed.entries:
        title = getattr(entry, "title", "")
        link = getattr(entry, "link", "")
        if not title:
            continue
        articles.append(
            {
                "source": "reddit",
                "external_id": getattr(entry, "id", link) or link,
                "title": title,
                "url": link,
                "summary": f"r/{subreddit}",
                "score": 0,
                "comments": 0,
                "published_at": _entry_date(entry),
            }
        )
    return articles


async def fetch_reddit() -> list[dict]:
    async with httpx.AsyncClient(timeout=15, headers={"User-Agent": USER_AGENT}, follow_redirects=True) as client:
        results = await asyncio.gather(
            *[_fetch_subreddit(client, sub) for sub in REDDIT_SUBREDDITS],
            return_exceptions=True,
        )
    articles: list[dict] = []
    for result in results:
        if not isinstance(result, Exception):
            articles.extend(result)
    return articles
