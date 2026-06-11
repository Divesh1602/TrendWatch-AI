"""Plain-language, jargon-free summaries for individual articles."""

import json
import logging
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Article
from .llm import generate

logger = logging.getLogger("trendwatch.simplify")

BATCH_SIZE = 10


async def _summarize_batch(articles: list[Article]) -> list[str] | None:
    numbered = []
    for i, a in enumerate(articles):
        line = f"{i + 1}. {a.title}"
        excerpt = (a.summary or "").strip().replace("\n", " ")[:200]
        if excerpt and excerpt.lower() != a.title.lower():
            line += f" — {excerpt}"
        numbered.append(line)

    prompt = (
        "Explain each of these tech news items in ONE short, simple sentence that a "
        "non-technical person could understand. No jargon — if a technical term is "
        "unavoidable, briefly say what it means. Don't just repeat the headline; "
        "explain what happened and why it matters.\n\n"
        + "\n".join(numbered)
        + f'\n\nRespond with ONLY a JSON array of {len(articles)} strings, in the same order.'
    )
    response = await generate(
        prompt,
        system="You explain tech news to everyday people, simply and accurately. Output only valid JSON.",
    )
    if not response:
        return None
    match = re.search(r"\[.*\]", response, re.DOTALL)
    if not match:
        return None
    try:
        summaries = json.loads(match.group(0))
    except ValueError:
        logger.warning("could not parse simplify JSON")
        return None
    if not isinstance(summaries, list) or len(summaries) != len(articles):
        return None
    return [str(s).strip()[:400] for s in summaries]


async def simplify_pending(db: Session, limit: int = 40) -> int:
    """Summarize articles that don't yet have a plain-language summary, newest first.

    Capped per run to stay within free-tier rate limits; the scheduler catches
    up the backlog over successive refreshes.
    """
    pending = list(
        db.scalars(
            select(Article)
            .where(Article.ai_summary == "")
            .order_by(Article.published_at.desc())
            .limit(limit)
        )
    )
    if not pending:
        return 0

    done = 0
    for i in range(0, len(pending), BATCH_SIZE):
        batch = pending[i:i + BATCH_SIZE]
        summaries = await _summarize_batch(batch)
        if summaries is None:  # provider down — try again next refresh
            break
        for article, summary in zip(batch, summaries):
            article.ai_summary = summary
        db.commit()
        done += len(batch)

    logger.info("simplified %d articles (%d still pending)", done, max(len(pending) - done, 0))
    return done
