from datetime import datetime, timezone

import httpx

from ..config import HN_LIMIT, USER_AGENT

ALGOLIA_URL = "https://hn.algolia.com/api/v1/search"


async def fetch_hackernews() -> list[dict]:
    async with httpx.AsyncClient(timeout=15, headers={"User-Agent": USER_AGENT}) as client:
        resp = await client.get(
            ALGOLIA_URL,
            params={"tags": "front_page", "hitsPerPage": HN_LIMIT},
        )
        resp.raise_for_status()
        hits = resp.json().get("hits", [])

    articles = []
    for hit in hits:
        title = hit.get("title") or hit.get("story_title")
        if not title:
            continue
        articles.append(
            {
                "source": "hackernews",
                "external_id": str(hit["objectID"]),
                "title": title,
                "url": hit.get("url") or f"https://news.ycombinator.com/item?id={hit['objectID']}",
                "summary": "",
                "score": hit.get("points") or 0,
                "comments": hit.get("num_comments") or 0,
                "published_at": datetime.fromtimestamp(hit.get("created_at_i", 0), tz=timezone.utc),
            }
        )
    return articles
