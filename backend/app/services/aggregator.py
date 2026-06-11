import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..ai.discovery import discover_new_tech, enrich_discoveries
from ..ai.sentiment import score_titles
from ..ai.simplify import simplify_pending
from ..ai.topics import build_pattern, extract_topics
from ..fetchers import fetch_all
from ..models import Article, CustomTopic

logger = logging.getLogger("trendwatch.aggregator")


def custom_topic_patterns(db: Session) -> dict:
    return {t.name: build_pattern(t.name) for t in db.scalars(select(CustomTopic))}


async def run_aggregation(db: Session) -> dict:
    """Fetch from all sources, analyze, and store new articles. Returns stats."""
    raw = await fetch_all()
    logger.info("fetched %d articles", len(raw))

    existing = {
        (source, external_id)
        for source, external_id in db.execute(select(Article.source, Article.external_id))
    }
    fresh = [a for a in raw if (a["source"], a["external_id"]) not in existing]

    # Batch sentiment in chunks so a single slow LLM call can't stall everything
    sentiments: list[float] = []
    chunk_size = 20
    for i in range(0, len(fresh), chunk_size):
        chunk = fresh[i:i + chunk_size]
        sentiments.extend(await score_titles([a["title"] for a in chunk]))

    custom = custom_topic_patterns(db)
    for item, sentiment in zip(fresh, sentiments):
        topics = extract_topics(f"{item['title']} {item['summary']}", custom)
        db.add(
            Article(
                **item,
                sentiment=sentiment,
                topics=",".join(topics),
            )
        )
    db.commit()
    logger.info("stored %d new articles", len(fresh))

    # Scan the last 48h (not just this batch) so older stored articles are
    # covered too; the name-based dedupe in discover_new_tech keeps it idempotent.
    since = datetime.now(timezone.utc) - timedelta(hours=48)
    recent = db.scalars(select(Article).where(Article.published_at >= since))
    discovered = await discover_new_tech(
        db,
        [{"source": a.source, "title": a.title, "url": a.url, "summary": a.summary} for a in recent],
    )
    await enrich_discoveries(db)
    simplified = await simplify_pending(db)
    return {"fetched": len(raw), "new": len(fresh), "discovered": discovered, "simplified": simplified}
