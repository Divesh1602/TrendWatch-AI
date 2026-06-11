from collections import Counter

from ..models import Article
from .llm import generate, get_active_backend


def _fallback_digest(articles: list[Article], period: str) -> str:
    """Template digest used when no LLM is available."""
    topic_counts: Counter[str] = Counter()
    for a in articles:
        for t in filter(None, a.topics.split(",")):
            topic_counts[t] += 1

    top = sorted(articles, key=lambda a: a.score + a.comments, reverse=True)[:8]
    lines = [f"## Tech {period.capitalize()} Digest", ""]
    if topic_counts:
        hot = ", ".join(f"**{t}** ({c} mentions)" for t, c in topic_counts.most_common(6))
        lines += [f"Trending topics this {('day' if period == 'daily' else 'week')}: {hot}.", ""]
    lines.append("### Top stories")
    for a in top:
        sentiment = "📈" if a.sentiment > 0.2 else "📉" if a.sentiment < -0.2 else "➖"
        lines.append(f"- {sentiment} [{a.title}]({a.url}) — {a.source}, {a.score} points")
    lines += ["", "_AI summary unavailable (no LLM provider reachable) — showing automated digest._"]
    return "\n".join(lines)


async def generate_digest(articles: list[Article], period: str) -> tuple[str, str]:
    """Return (digest_markdown, generator_name)."""
    if not articles:
        return f"No articles collected for the {period} digest yet. Trigger a refresh first.", "fallback"

    ranked = sorted(articles, key=lambda a: a.score + a.comments, reverse=True)[:30]
    headlines = "\n".join(
        f"- [{a.source}] {a.title} (score {a.score}, sentiment {a.sentiment:+.1f})"
        for a in ranked
    )
    window = "24 hours" if period == "daily" else "7 days"
    prompt = (
        f"You are TrendWatch AI, a tech trend analyst. Below are top tech headlines "
        f"from the last {window} across Hacker News, Reddit, dev.to, TechCrunch and Product Hunt.\n\n"
        f"{headlines}\n\n"
        "Write a concise markdown digest with these sections:\n"
        "## Key Trends — 3-4 bullet points on the biggest themes\n"
        "## Rising — tech/topics gaining hype\n"
        "## Cooling — tech/topics losing steam or facing negativity\n"
        "## Bottom Line — one-sentence takeaway for developers and founders\n\n"
        "Be specific, reference the actual headlines, and keep it under 300 words."
    )
    response = await generate(prompt, system="You are a sharp, concise tech industry analyst.")
    if response:
        backend = await get_active_backend()
        return response, backend[1] if backend else "llm"
    return _fallback_digest(articles, period), "fallback"
