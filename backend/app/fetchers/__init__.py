import asyncio
import logging

from .devto import fetch_devto
from .hackernews import fetch_hackernews
from .reddit import fetch_reddit
from .rss import fetch_rss_feeds

logger = logging.getLogger("trendwatch.fetchers")

SOURCES = ["hackernews", "reddit", "devto", "techcrunch", "producthunt"]


async def fetch_all() -> list[dict]:
    """Run every fetcher concurrently; a failing source never blocks the rest."""
    results = await asyncio.gather(
        fetch_hackernews(),
        fetch_reddit(),
        fetch_devto(),
        fetch_rss_feeds(),
        return_exceptions=True,
    )
    articles: list[dict] = []
    for result in results:
        if isinstance(result, Exception):
            logger.warning("fetcher failed: %s", result)
        else:
            articles.extend(result)
    return articles
