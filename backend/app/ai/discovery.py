"""Detect newly introduced technologies from launch/release headlines."""

import json
import logging
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Discovery
from .llm import generate, get_active_backend

logger = logging.getLogger("trendwatch.discovery")

CATEGORIES = {"ai-model", "dev-tool", "framework", "library", "app", "hardware", "platform", "other"}

_LAUNCH_RE = re.compile(
    r"\b(launch(es|ed|ing)?|introduc(es|ed|ing)|announc(es|ed|ing)|releas(es|ed|ing)"
    r"|unveil(s|ed)?|open[- ]sourc(es|ed|ing)|debut(s|ed)?|now available|goes live"
    r"|show hn|v\d+(\.\d+)+\b|version \d+)\b",
    re.IGNORECASE,
)


def is_launch_headline(source: str, title: str) -> bool:
    # Everything on Product Hunt is by definition a new product
    return source == "producthunt" or bool(_LAUNCH_RE.search(title))


def _clean_summary(summary: str) -> str:
    return next((l.strip() for l in (summary or "").splitlines() if l.strip()), "")[:200]


def _heuristic_extract(source: str, title: str, summary: str = "") -> tuple[str, str] | None:
    """Best-effort name/description split without an LLM."""
    m = re.match(r"show hn:\s*(.+?)(?:\s*[-–—:]\s*(.+))?$", title, re.IGNORECASE)
    if m:
        return m.group(1).strip(), (m.group(2) or "").strip()
    if source == "producthunt":
        parts = re.split(r"\s+[-–—]\s+", title, maxsplit=1)
        description = parts[1].strip() if len(parts) > 1 else _clean_summary(summary)
        return parts[0].strip(), description
    m = re.search(
        r"(?:launches|introduces|unveils|releases|announces|open[- ]sources)\s+(.{3,80}?)(?:[,.]|$)",
        title,
        re.IGNORECASE,
    )
    if m:
        return m.group(1).strip(), title
    return None


def _candidate_line(i: int, c: dict) -> str:
    line = f"{i + 1}. [{c['source']}] {c['title']}"
    summary = _clean_summary(c.get("summary", ""))
    if summary and summary.lower() != c["title"].lower():
        line += f" — {summary}"
    return line


async def _llm_extract(candidates: list[dict]) -> list[dict] | None:
    numbered = "\n".join(_candidate_line(i, c) for i, c in enumerate(candidates))
    prompt = (
        "Below are tech news headlines. Identify ONLY the ones announcing a genuinely NEW "
        "technology being introduced to the market: a new product, developer tool, framework, "
        "library, AI model, hardware or platform (not opinion pieces, funding news, or updates "
        "to well-established products).\n\n"
        f"{numbered}\n\n"
        "Respond with ONLY a JSON array, one object per new technology:\n"
        '[{"n": <headline number>, "name": "<technology name>", '
        '"description": "<one sentence: what it is>", '
        '"category": "ai-model|dev-tool|framework|library|app|hardware|platform|other"}]\n'
        "If none qualify, respond with []."
    )
    response = await generate(prompt, system="You extract structured data. Output only valid JSON.")
    if not response:
        return None
    match = re.search(r"\[.*\]", response, re.DOTALL)
    if not match:
        return None
    try:
        items = json.loads(match.group(0))
    except ValueError:
        logger.warning("could not parse discovery JSON")
        return None

    results = []
    for item in items:
        try:
            idx = int(item["n"]) - 1
            name = str(item["name"]).strip()
        except (KeyError, TypeError, ValueError):
            continue
        if not (0 <= idx < len(candidates)) or not (2 <= len(name) <= 100):
            continue
        category = str(item.get("category", "other")).strip().lower()
        results.append(
            {
                "article": candidates[idx],
                "name": name,
                "description": str(item.get("description", "")).strip()[:300],
                "category": category if category in CATEGORIES else "other",
            }
        )
    return results


async def discover_new_tech(db: Session, articles: list[dict]) -> int:
    """Scan articles for launch announcements and store newly seen technologies."""
    candidates = [a for a in articles if is_launch_headline(a["source"], a["title"])]
    if not candidates:
        return 0

    existing = {name.lower() for (name,) in db.execute(select(Discovery.name))}
    backend = await get_active_backend()
    added = 0

    chunk_size = 12
    for i in range(0, len(candidates), chunk_size):
        chunk = candidates[i:i + chunk_size]
        extracted = await _llm_extract(chunk) if backend else None

        if extracted is None:  # LLM unavailable or unparseable → heuristics
            extracted = []
            for c in chunk:
                result = _heuristic_extract(c["source"], c["title"], c.get("summary", ""))
                if result:
                    extracted.append(
                        {"article": c, "name": result[0], "description": result[1], "category": "other"}
                    )
        else:
            # Product Hunt entries are launches by definition — if the LLM skipped
            # one (e.g. a bare product name it couldn't classify), add it heuristically
            covered = {id(item["article"]) for item in extracted}
            for c in chunk:
                if c["source"] == "producthunt" and id(c) not in covered:
                    result = _heuristic_extract(c["source"], c["title"], c.get("summary", ""))
                    if result:
                        extracted.append(
                            {"article": c, "name": result[0], "description": result[1], "category": "app"}
                        )

        for item in extracted:
            key = item["name"].lower()
            if key in existing:
                continue
            existing.add(key)
            db.add(
                Discovery(
                    name=item["name"],
                    description=item["description"],
                    category=item["category"],
                    url=item["article"].get("url", ""),
                    source=item["article"].get("source", ""),
                    extracted_by=backend[1] if backend else "heuristic",
                )
            )
            added += 1

    db.commit()
    logger.info("discovered %d new technologies from %d launch headlines", added, len(candidates))
    return added


async def enrich_discoveries(db: Session, limit: int = 24) -> int:
    """Write a 2-3 sentence summary for discoveries that only have a tagline."""
    pending = list(
        db.scalars(
            select(Discovery)
            .where(Discovery.summary == "")
            .order_by(Discovery.first_seen.desc())
            .limit(limit)
        )
    )
    if not pending:
        return 0

    done = 0
    chunk_size = 8
    for i in range(0, len(pending), chunk_size):
        chunk = pending[i:i + chunk_size]
        numbered = "\n".join(
            f"{j + 1}. {d.name} ({d.category}, seen on {d.source}) — tagline: {d.description or 'none'}"
            for j, d in enumerate(chunk)
        )
        prompt = (
            "For each newly launched technology below, write a 2-3 sentence summary for a "
            "tech-curious reader: what it does, who it's for, and why it might matter. "
            "Base it ONLY on the name, category and tagline given (plus common knowledge "
            "of the space) — do not invent specifics like pricing, features or companies.\n\n"
            f"{numbered}\n\n"
            f"Respond with ONLY a JSON array of {len(chunk)} strings, in the same order."
        )
        response = await generate(
            prompt, system="You write honest, plain-language product summaries. Output only valid JSON."
        )
        if not response:
            break
        match = re.search(r"\[.*\]", response, re.DOTALL)
        if not match:
            continue
        try:
            summaries = json.loads(match.group(0))
        except ValueError:
            continue
        if not isinstance(summaries, list) or len(summaries) != len(chunk):
            continue
        for d, s in zip(chunk, summaries):
            d.summary = str(s).strip()[:500]
        db.commit()
        done += len(chunk)

    logger.info("enriched %d discoveries with summaries", done)
    return done
