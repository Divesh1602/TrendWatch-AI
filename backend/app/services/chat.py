"""Context-aware chat: the AI already knows the topic/discovery being discussed."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..ai.llm import chat as llm_chat
from ..ai.llm import get_active_backend
from ..models import Article, Discovery
from .trends import compute_trends

MAX_TURNS = 12
MAX_CONTENT_CHARS = 2000

BASE_PERSONA = (
    "You are TrendWatch AI, a friendly tech-trends analyst chatting inside a news "
    "dashboard. Answer in plain language, be specific, cite the headlines from your "
    "context when relevant, and keep answers short (2-5 sentences) unless asked for more. "
    "If something isn't in your context, say so honestly instead of inventing facts."
)


def _topic_context(db: Session, topic: str) -> str:
    trend = next((t for t in compute_trends(db, min_mentions=1) if t["topic"] == topic), None)
    since = datetime.now(timezone.utc) - timedelta(hours=48)
    articles = [
        a for a in db.scalars(select(Article).where(Article.published_at >= since))
        if topic in a.topics.split(",")
    ]
    articles.sort(key=lambda a: a.score + a.comments, reverse=True)

    lines = [f"The user is asking about the tech topic: {topic}"]
    if trend:
        lines.append(
            f"Current buzz: {trend['mentions']} mentions in the last 24h "
            f"(vs {trend['previous_mentions']} the day before), status: {trend['status']}, "
            f"coverage sentiment {trend['sentiment']:+.2f} (-1 negative .. +1 positive)."
        )
    else:
        lines.append("This topic has no mentions in the last 24h — it's quiet right now.")
    if articles:
        lines.append("Recent coverage (last 48h):")
        for a in articles[:8]:
            line = f"- [{a.source}] {a.title}"
            if a.ai_summary:
                line += f" — {a.ai_summary}"
            lines.append(line)
    return "\n".join(lines)


def _discovery_context(db: Session, discovery_id: int) -> str | None:
    d = db.get(Discovery, discovery_id)
    if d is None:
        return None
    return (
        f"The user is asking about a newly launched technology.\n"
        f"Name: {d.name}\n"
        f"Tagline: {d.description or 'unknown'}\n"
        f"Summary: {d.summary or 'none'}\n"
        f"Category: {d.category}\n"
        f"Spotted on: {d.source} ({d.first_seen:%Y-%m-%d})\n"
        f"Announcement link: {d.url}\n"
        "Note: this is everything known about it from the announcement; be honest "
        "about the limits of that."
    )


async def chat_about(
    db: Session,
    messages: list[dict],
    topic: str | None = None,
    discovery_id: int | None = None,
) -> tuple[str | None, str]:
    if topic:
        context = _topic_context(db, topic)
    elif discovery_id is not None:
        context = _discovery_context(db, discovery_id)
        if context is None:
            return None, "unknown-discovery"
    else:
        context = "The user is asking about today's tech news in general."

    today = datetime.now(timezone.utc).strftime("%B %d, %Y")
    system = f"{BASE_PERSONA}\n\nToday is {today}.\n\nCONTEXT:\n{context}"

    trimmed = [
        {"role": m["role"], "content": m["content"][:MAX_CONTENT_CHARS]}
        for m in messages[-MAX_TURNS:]
        if m.get("role") in ("user", "assistant") and m.get("content")
    ]
    reply = await llm_chat(trimmed, system=system)
    backend = await get_active_backend()
    return reply, backend[1] if backend else "offline"
