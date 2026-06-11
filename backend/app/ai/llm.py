"""Groq LLM client. Every feature degrades to a heuristic fallback when no key is set."""

import logging

import httpx

from ..config import GROQ_API_KEY, GROQ_BASE_URL, GROQ_MODEL

logger = logging.getLogger("trendwatch.llm")

_enabled = bool(GROQ_API_KEY)


async def get_active_backend() -> tuple[str, str] | None:
    """Return (provider, model) when AI is available, else None."""
    return ("groq", GROQ_MODEL) if _enabled else None


async def generate(prompt: str, system: str = "", timeout: float = 120) -> str | None:
    """Single-shot generation. None means the caller should use its fallback."""
    if not _enabled:
        return None
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                f"{GROQ_BASE_URL}/chat/completions",
                headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
                json={"model": GROQ_MODEL, "messages": messages, "temperature": 0.3},
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"].strip()
    except Exception as exc:
        logger.warning("groq generate failed: %s", exc)
        return None


async def chat(messages: list[dict], system: str = "", timeout: float = 120) -> str | None:
    """Multi-turn chat. None means no AI is available right now."""
    if not _enabled:
        return None
    payload = ([{"role": "system", "content": system}] if system else []) + messages
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                f"{GROQ_BASE_URL}/chat/completions",
                headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
                json={"model": GROQ_MODEL, "messages": payload, "temperature": 0.5},
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"].strip()
    except Exception as exc:
        logger.warning("groq chat failed: %s", exc)
        return None
