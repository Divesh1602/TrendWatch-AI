from collections import defaultdict
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Article


def _bucket_articles(db: Session, since: datetime) -> list[Article]:
    return list(
        db.scalars(select(Article).where(Article.published_at >= since))
    )


def _topic_stats(articles: list[Article]) -> dict[str, dict]:
    stats: dict[str, dict] = defaultdict(lambda: {"mentions": 0, "sentiment_sum": 0.0, "score_sum": 0})
    for a in articles:
        for topic in filter(None, a.topics.split(",")):
            s = stats[topic]
            s["mentions"] += 1
            s["sentiment_sum"] += a.sentiment
            s["score_sum"] += a.score
    return stats


def _status(growth: float, sentiment: float) -> str:
    if growth > 0.5 and sentiment >= 0:
        return "hot"
    if growth > 0.1:
        return "rising"
    if growth < -0.3 or sentiment < -0.3:
        return "cooling"
    return "steady"


def compute_trends(db: Session, window_hours: int = 24, min_mentions: int = 2) -> list[dict]:
    """Compare topic mentions/sentiment in the current window vs the previous one."""
    now = datetime.now(timezone.utc)
    current = _topic_stats(_bucket_articles(db, now - timedelta(hours=window_hours)))
    previous_articles = [
        a for a in _bucket_articles(db, now - timedelta(hours=window_hours * 2))
        if a.published_at.replace(tzinfo=timezone.utc) < now - timedelta(hours=window_hours)
    ]
    previous = _topic_stats(previous_articles)

    trends = []
    for topic, stats in current.items():
        mentions = stats["mentions"]
        if mentions < min_mentions:
            continue
        prev_mentions = previous.get(topic, {}).get("mentions", 0)
        growth = (mentions - prev_mentions) / max(prev_mentions, 1)
        sentiment = stats["sentiment_sum"] / mentions
        hype = round(mentions * (1 + max(growth, 0)) * (1 + max(sentiment, 0)), 1)
        trends.append(
            {
                "topic": topic,
                "mentions": mentions,
                "previous_mentions": prev_mentions,
                "growth": round(growth, 2),
                "sentiment": round(sentiment, 2),
                "hype_score": hype,
                "status": _status(growth, sentiment),
            }
        )
    trends.sort(key=lambda t: t["hype_score"], reverse=True)
    return trends


def topic_history(db: Session, topic: str, days: int = 7) -> list[dict]:
    """Daily mention counts and average sentiment for one topic — feeds the graphs."""
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=days)
    articles = _bucket_articles(db, since)

    buckets: dict[str, dict] = {}
    for offset in range(days, -1, -1):
        day = (now - timedelta(days=offset)).strftime("%Y-%m-%d")
        buckets[day] = {"date": day, "mentions": 0, "sentiment_sum": 0.0}

    for a in articles:
        if topic not in a.topics.split(","):
            continue
        day = a.published_at.strftime("%Y-%m-%d")
        if day in buckets:
            buckets[day]["mentions"] += 1
            buckets[day]["sentiment_sum"] += a.sentiment

    return [
        {
            "date": b["date"],
            "mentions": b["mentions"],
            "sentiment": round(b["sentiment_sum"] / b["mentions"], 2) if b["mentions"] else 0.0,
        }
        for b in buckets.values()
    ]


def build_notifications(db: Session, tracked: list[str]) -> list[dict]:
    """Smart alerts for the user's tracked stack, based on current trends."""
    trends = {t["topic"]: t for t in compute_trends(db, min_mentions=1)}
    notifications = []
    for topic in tracked:
        trend = trends.get(topic)
        if trend is None:
            notifications.append(
                {
                    "topic": topic,
                    "level": "info",
                    "message": f"No recent activity for '{topic}' — it's quiet out there.",
                }
            )
            continue
        status = trend["status"]
        if status == "hot":
            level, message = "success", (
                f"🔥 {topic} is on fire — {trend['mentions']} mentions in 24h "
                f"(up from {trend['previous_mentions']}), sentiment {trend['sentiment']:+.2f}."
            )
        elif status == "rising":
            level, message = "success", (
                f"📈 {topic} is trending up: {trend['mentions']} mentions, "
                f"growth {trend['growth']:+.0%}."
            )
        elif status == "cooling":
            level, message = "warning", (
                f"📉 {topic} is cooling down — sentiment {trend['sentiment']:+.2f}, "
                f"growth {trend['growth']:+.0%}. Worth keeping an eye on."
            )
        else:
            level, message = "info", (
                f"➖ {topic} is steady with {trend['mentions']} mentions in the last 24h."
            )
        notifications.append({"topic": topic, "level": level, "message": message})
    return notifications
