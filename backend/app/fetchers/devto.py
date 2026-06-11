from datetime import datetime, timezone

import httpx

from ..config import DEVTO_LIMIT, USER_AGENT


async def fetch_devto() -> list[dict]:
    async with httpx.AsyncClient(timeout=15, headers={"User-Agent": USER_AGENT}) as client:
        resp = await client.get(
            "https://dev.to/api/articles",
            params={"top": "1", "per_page": DEVTO_LIMIT},
        )
        resp.raise_for_status()
        posts = resp.json()

    articles = []
    for post in posts:
        published = post.get("published_at") or post.get("created_at")
        try:
            published_at = datetime.fromisoformat(published.replace("Z", "+00:00"))
        except (AttributeError, ValueError):
            published_at = datetime.now(timezone.utc)
        articles.append(
            {
                "source": "devto",
                "external_id": str(post["id"]),
                "title": post.get("title", ""),
                "url": post.get("url", ""),
                "summary": post.get("description", "") or "",
                "score": post.get("positive_reactions_count") or 0,
                "comments": post.get("comments_count") or 0,
                "published_at": published_at,
            }
        )
    return articles
