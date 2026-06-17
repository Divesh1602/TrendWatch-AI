import asyncio
import logging
import time
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import schemas
from .ai.llm import get_active_backend
from .ai.summarizer import generate_digest
from .ai.topics import TECH_TOPICS
from .config import CORS_ORIGINS, FETCH_INTERVAL_MINUTES, FRONTEND_DIST
from .database import Base, SessionLocal, engine, get_db, run_migrations
from .fetchers import SOURCES
from .ai.topics import build_pattern
from .models import Article, CustomTopic, Digest, Discovery, Subscription
from .services.aggregator import run_aggregation
from .services.chat import chat_about
from .services.compare import compare_topics
from .services.delivery import deliver_due, deliver_to, email_configured
from .services.headlines import cached_headlines, headlines_stale, topic_headlines
from .services.insights import topic_insight
from .services.research import research as run_research
from .services.stack_report import stack_report
from .services.trends import build_notifications, compute_trends, topic_history

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger("trendwatch")

def _init_db(retries: int = 5, delay: float = 3) -> None:
    """Create/upgrade the schema, tolerating a briefly unreachable database
    (free-tier Postgres instances cold-start)."""
    for attempt in range(1, retries + 1):
        try:
            run_migrations()
            Base.metadata.create_all(bind=engine)
            return
        except Exception as exc:
            if attempt == retries:
                raise
            logger.warning("database init attempt %d/%d failed: %s — retrying", attempt, retries, exc)
            time.sleep(delay)


_refresh_lock = asyncio.Lock()


async def _refresh() -> dict:
    async with _refresh_lock:
        db = SessionLocal()
        try:
            return await run_aggregation(db)
        finally:
            db.close()


_warming_headlines = False


async def _warm_headlines(topics: list[str]) -> None:
    """Regenerate the headline cache off the request path (calls the LLM)."""
    global _warming_headlines
    if _warming_headlines:
        return
    _warming_headlines = True
    try:
        db = SessionLocal()
        try:
            await topic_headlines(db, topics)
        finally:
            db.close()
    except Exception as exc:
        logger.warning("headline warm failed: %s", exc)
    finally:
        _warming_headlines = False


async def _get_or_create_digest(db: Session, period: str, force: bool = False) -> Digest:
    """Return a recent cached digest or generate a fresh one."""
    max_age = timedelta(hours=6) if period == "daily" else timedelta(hours=24)
    cached = db.scalars(
        select(Digest).where(Digest.period == period).order_by(Digest.created_at.desc())
    ).first()
    if cached and not force:
        created = cached.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - created < max_age:
            return cached

    hours = 24 if period == "daily" else 24 * 7
    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    recent = list(db.scalars(select(Article).where(Article.published_at >= since)))
    content, generated_by = await generate_digest(recent, period)
    entry = Digest(period=period, content=content, generated_by=generated_by, article_count=len(recent))
    db.add(entry)
    db.commit()
    return entry


async def _scheduler():
    while True:
        try:
            stats = await _refresh()
            logger.info("scheduled refresh: %s", stats)
            # Warm the headline cache in the background so /trends serves instantly.
            db = SessionLocal()
            try:
                top = [t["topic"] for t in compute_trends(db)[:12]]
            finally:
                db.close()
            if top:
                await _warm_headlines(top)
        except Exception as exc:
            logger.error("scheduled refresh failed: %s", exc)
        try:
            db = SessionLocal()
            try:
                async def _digest_md():
                    return (await _get_or_create_digest(db, "daily")).content
                await deliver_due(db, _digest_md)
            finally:
                db.close()
        except Exception as exc:
            logger.error("digest delivery failed: %s", exc)
        await asyncio.sleep(FETCH_INTERVAL_MINUTES * 60)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await asyncio.to_thread(_init_db)
    task = asyncio.create_task(_scheduler())
    yield
    task.cancel()


app = FastAPI(title="TrendWatch AI", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.get("/api/health", response_model=schemas.HealthOut)
async def health(db: Session = Depends(get_db)):
    backend = await get_active_backend()
    count = db.scalar(select(func.count(Article.id))) or 0
    return {
        "status": "ok",
        "articles": count,
        "ai_provider": backend[0] if backend else None,
        "ai_model": backend[1] if backend else None,
        "ai_enabled": backend is not None,
    }


@app.post("/api/refresh", response_model=schemas.RefreshResult)
async def refresh():
    return await _refresh()


@app.get("/api/sources")
def sources():
    return {"sources": SOURCES}


def _known_topic(db: Session, topic: str) -> bool:
    if topic in TECH_TOPICS:
        return True
    return db.scalars(select(CustomTopic).where(CustomTopic.name == topic)).first() is not None


@app.get("/api/topics")
def topics(db: Session = Depends(get_db)):
    custom = [t.name for t in db.scalars(select(CustomTopic))]
    return {"topics": sorted(set(TECH_TOPICS) | set(custom)), "custom": sorted(custom)}


@app.post("/api/custom-topics", response_model=schemas.CustomTopicOut)
def add_custom_topic(body: schemas.CustomTopicIn, db: Session = Depends(get_db)):
    name = body.name.strip().lower()
    if not (2 <= len(name) <= 64):
        raise HTTPException(status_code=422, detail="Keyword must be 2-64 characters")
    if name in TECH_TOPICS:
        raise HTTPException(status_code=409, detail=f"'{name}' is already a built-in topic")
    existing = db.scalars(select(CustomTopic).where(CustomTopic.name == name)).first()
    if existing:
        return existing

    entry = CustomTopic(name=name)
    db.add(entry)

    # Backfill: tag matching articles from the last 14 days so trends/insights
    # for the new keyword work immediately instead of starting from zero.
    pattern = build_pattern(name)
    since = datetime.now(timezone.utc) - timedelta(days=14)
    for article in db.scalars(select(Article).where(Article.published_at >= since)):
        if pattern.search(f"{article.title} {article.summary}"):
            current = [t for t in article.topics.split(",") if t]
            if name not in current:
                article.topics = ",".join(current + [name])
    db.commit()
    return entry


@app.delete("/api/custom-topics/{name}")
def delete_custom_topic(name: str, db: Session = Depends(get_db)):
    entry = db.scalars(select(CustomTopic).where(CustomTopic.name == name)).first()
    if entry is None:
        raise HTTPException(status_code=404, detail="Unknown custom topic")
    db.delete(entry)
    db.commit()
    return {"deleted": name}


def _masked(sub: Subscription) -> dict:
    """Never expose full email addresses — they're personal data on a no-auth site."""
    name, _, domain = sub.target.partition("@")
    target = f"{name[0]}•••@{domain}" if domain else "•••"
    return {"id": sub.id, "target": target, "last_sent_at": sub.last_sent_at}


@app.get("/api/subscriptions", response_model=list[schemas.SubscriptionOut])
def list_subscriptions(db: Session = Depends(get_db)):
    return [_masked(s) for s in db.scalars(select(Subscription))]


@app.post("/api/subscriptions", response_model=schemas.SubscriptionOut)
def add_subscription(body: schemas.SubscriptionIn, db: Session = Depends(get_db)):
    target = body.target.strip()
    if "@" not in target or "." not in target.split("@")[-1]:
        raise HTTPException(status_code=422, detail="That doesn't look like a valid email address")
    if not email_configured():
        raise HTTPException(status_code=422, detail="Email delivery isn't set up on this server yet")
    entry = Subscription(kind="email", target=target)
    db.add(entry)
    db.commit()
    return _masked(entry)


@app.delete("/api/subscriptions/{sub_id}")
def delete_subscription(sub_id: int, db: Session = Depends(get_db)):
    entry = db.get(Subscription, sub_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="Unknown subscription")
    db.delete(entry)
    db.commit()
    return {"deleted": sub_id}


@app.post("/api/subscriptions/{sub_id}/send")
async def send_subscription_now(sub_id: int, db: Session = Depends(get_db)):
    entry = db.get(Subscription, sub_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="Unknown subscription")
    digest_entry = await _get_or_create_digest(db, "daily")
    try:
        await deliver_to(entry, digest_entry.content)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Delivery failed: {exc}")
    entry.last_sent_at = datetime.now(timezone.utc)
    db.commit()
    return {"sent": True}


@app.get("/api/stack-report", response_model=schemas.StackReportOut)
async def get_stack_report(
    topics: str = Query(min_length=2, description="Comma-separated tracked topics"),
    db: Session = Depends(get_db),
):
    tracked = [t.strip().lower() for t in topics.split(",") if t.strip()][:12]
    if not tracked:
        raise HTTPException(status_code=422, detail="No topics given")
    return await stack_report(db, tracked)


@app.get("/api/compare", response_model=schemas.CompareOut)
async def compare(a: str, b: str, db: Session = Depends(get_db)):
    a, b = a.strip().lower(), b.strip().lower()
    if a == b:
        raise HTTPException(status_code=422, detail="Pick two different topics")
    for t in (a, b):
        if not _known_topic(db, t):
            raise HTTPException(status_code=404, detail=f"Unknown topic '{t}' — add it as a custom keyword first")
    return await compare_topics(db, a, b)


@app.get("/api/articles", response_model=list[schemas.ArticleOut])
def articles(
    source: str | None = None,
    topic: str | None = None,
    hours: int = Query(default=48, le=24 * 30),
    limit: int = Query(default=50, le=200),
    db: Session = Depends(get_db),
):
    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    stmt = select(Article).where(Article.published_at >= since)
    if source:
        stmt = stmt.where(Article.source == source)
    if topic:
        stmt = stmt.where(Article.topics.contains(topic))
    stmt = stmt.order_by((Article.score + Article.comments).desc()).limit(limit)
    results = list(db.scalars(stmt))
    if topic:  # contains() is substring matching; filter to exact topic names
        results = [a for a in results if topic in a.topics.split(",")]
    return results


@app.get("/api/trends", response_model=list[schemas.TrendOut])
async def trends(
    window_hours: int = Query(default=24, le=24 * 7),
    db: Session = Depends(get_db),
):
    data = compute_trends(db, window_hours=window_hours)
    # Headlines come from cache only — instant. If they're stale, regenerate in
    # the background so a later request gets them; never block this response.
    top = [t["topic"] for t in data[:12]]
    headlines = cached_headlines(top)
    for t in data:
        t["headline"] = headlines.get(t["topic"], "")
    if headlines_stale(top):
        asyncio.create_task(_warm_headlines(top))
    return data


@app.get("/api/trends/{topic}", response_model=list[schemas.TopicHistoryPoint])
def trend_history(topic: str, days: int = Query(default=7, le=30), db: Session = Depends(get_db)):
    if not _known_topic(db, topic):
        raise HTTPException(status_code=404, detail=f"Unknown topic '{topic}'")
    return topic_history(db, topic, days=days)


@app.get("/api/trends/{topic}/insight", response_model=schemas.InsightOut)
async def trend_insight(topic: str, db: Session = Depends(get_db)):
    if not _known_topic(db, topic):
        raise HTTPException(status_code=404, detail=f"Unknown topic '{topic}'")
    return await topic_insight(db, topic)


@app.get("/api/discoveries", response_model=list[schemas.DiscoveryOut])
def discoveries(
    days: int = Query(default=14, le=90),
    category: str | None = None,
    limit: int = Query(default=30, le=100),
    db: Session = Depends(get_db),
):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    stmt = select(Discovery).where(Discovery.first_seen >= since)
    if category:
        stmt = stmt.where(Discovery.category == category)
    return list(db.scalars(stmt.order_by(Discovery.first_seen.desc()).limit(limit)))


@app.get("/api/notifications", response_model=list[schemas.NotificationOut])
def notifications(
    topics: str = Query(default="", description="Comma-separated tracked topics"),
    db: Session = Depends(get_db),
):
    tracked = [t.strip().lower() for t in topics.split(",") if t.strip()]
    if not tracked:
        return []
    return build_notifications(db, tracked)


@app.get("/api/research", response_model=schemas.ResearchOut)
async def research(
    q: str = Query(min_length=2, max_length=120),
    db: Session = Depends(get_db),
):
    return await run_research(db, q.strip())


@app.post("/api/chat", response_model=schemas.ChatReply)
async def chat(req: schemas.ChatRequest, db: Session = Depends(get_db)):
    if not req.messages:
        raise HTTPException(status_code=422, detail="messages must not be empty")
    if req.topic and not _known_topic(db, req.topic):
        raise HTTPException(status_code=404, detail=f"Unknown topic '{req.topic}'")
    reply, generated_by = await chat_about(
        db,
        [m.model_dump() for m in req.messages],
        topic=req.topic,
        discovery_id=req.discovery_id,
    )
    if generated_by == "unknown-discovery":
        raise HTTPException(status_code=404, detail="Unknown discovery")
    if reply is None:
        raise HTTPException(status_code=503, detail="No AI provider is reachable right now")
    return {"reply": reply, "generated_by": generated_by}


@app.get("/api/digest", response_model=schemas.DigestOut)
async def digest(
    period: str = Query(default="daily", pattern="^(daily|weekly)$"),
    force: bool = False,
    db: Session = Depends(get_db),
):
    return await _get_or_create_digest(db, period, force=force)


# ——— production: serve the built frontend from the same server ———
# Registered last so every /api/* route above wins; any other path falls
# back to the SPA's index.html.
if FRONTEND_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    async def spa(path: str):
        candidate = (FRONTEND_DIST / path).resolve()
        if path and candidate.is_file() and candidate.is_relative_to(FRONTEND_DIST):
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
else:
    logger.info("frontend/dist not found — running API-only (use `npm run build` for single-server mode)")
