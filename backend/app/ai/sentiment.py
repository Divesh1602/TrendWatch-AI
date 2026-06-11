import json
import logging
import re

from .llm import generate

logger = logging.getLogger("trendwatch.sentiment")

# Lexicon fallback used when no AI key is configured. Scores are heuristic.
_POSITIVE = {
    "launch": 0.4, "launches": 0.4, "release": 0.3, "releases": 0.3, "released": 0.3,
    "amazing": 0.8, "awesome": 0.8, "great": 0.6, "love": 0.7, "best": 0.6,
    "fast": 0.4, "faster": 0.5, "breakthrough": 0.8, "milestone": 0.6,
    "growth": 0.5, "growing": 0.5, "wins": 0.6, "win": 0.5, "success": 0.6,
    "improved": 0.5, "improvement": 0.5, "better": 0.4, "powerful": 0.5,
    "free": 0.3, "open-source": 0.4, "open": 0.2, "raises": 0.5, "funding": 0.4,
    "record": 0.4, "surges": 0.6, "soars": 0.6, "innovative": 0.5, "excited": 0.6,
}
_NEGATIVE = {
    "breach": -0.8, "hack": -0.6, "hacked": -0.8, "vulnerability": -0.6, "exploit": -0.6,
    "layoffs": -0.8, "layoff": -0.8, "fired": -0.6, "shutdown": -0.7, "shuts": -0.6,
    "dying": -0.7, "dead": -0.6, "fails": -0.6, "failed": -0.6, "failure": -0.6,
    "worst": -0.7, "terrible": -0.8, "awful": -0.8, "hate": -0.7, "broken": -0.5,
    "slow": -0.4, "slower": -0.4, "bug": -0.4, "bugs": -0.4, "crash": -0.5,
    "lawsuit": -0.6, "sued": -0.6, "ban": -0.5, "banned": -0.6, "scam": -0.8,
    "decline": -0.5, "drops": -0.4, "plunges": -0.7, "leak": -0.5, "leaked": -0.5,
    "outage": -0.6, "down": -0.3, "deprecated": -0.4, "killing": -0.6, "kills": -0.5,
}


def lexicon_sentiment(text: str) -> float:
    words = re.findall(r"[a-z+#.-]+", text.lower())
    scores = [_POSITIVE[w] for w in words if w in _POSITIVE]
    scores += [_NEGATIVE[w] for w in words if w in _NEGATIVE]
    if not scores:
        return 0.0
    return max(-1.0, min(1.0, sum(scores) / len(scores)))


async def score_titles(titles: list[str]) -> list[float]:
    """Sentiment for a batch of titles via LLM, lexicon fallback per title otherwise."""
    if not titles:
        return []

    numbered = "\n".join(f"{i + 1}. {t}" for i, t in enumerate(titles))
    prompt = (
        "Rate the sentiment of each tech headline from -1.0 (very negative: failures, "
        "layoffs, breaches, decline) to 1.0 (very positive: launches, breakthroughs, "
        "growth, praise). 0.0 is neutral.\n\n"
        f"{numbered}\n\n"
        f'Respond with ONLY a JSON array of {len(titles)} numbers, e.g. [0.5, -0.2, 0.0]'
    )
    response = await generate(prompt, system="You are a precise sentiment rating engine. Output only JSON.")

    if response:
        match = re.search(r"\[[^\]]*\]", response, re.DOTALL)
        if match:
            try:
                scores = json.loads(match.group(0))
                if isinstance(scores, list) and len(scores) == len(titles):
                    return [max(-1.0, min(1.0, float(s))) for s in scores]
            except (ValueError, TypeError):
                logger.warning("could not parse LLM sentiment response")

    return [lexicon_sentiment(t) for t in titles]
