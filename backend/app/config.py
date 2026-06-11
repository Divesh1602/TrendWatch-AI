import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv(path: Path) -> None:
    """Minimal .env loader — real env vars always win."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))


_load_dotenv(BASE_DIR / ".env")

# SQLite locally; point at Postgres in production (Neon/Supabase/Render give
# free instances). Hosts often hand out "postgres://" URLs — SQLAlchemy wants
# "postgresql://", so normalize. DATABASE_URL is the conventional host-provided name.
_raw_db_url = (
    os.getenv("TW_DATABASE_URL")
    or os.getenv("DATABASE_URL")
    or f"sqlite:///{BASE_DIR / 'trendwatch.db'}"
)
if _raw_db_url.startswith("postgres://"):
    _raw_db_url = _raw_db_url.replace("postgres://", "postgresql://", 1)
DATABASE_URL = _raw_db_url

# Server — PORT is what free hosts (Render, Railway) inject
HOST = os.getenv("TW_HOST", "0.0.0.0")
PORT = int(os.getenv("TW_PORT") or os.getenv("PORT") or "8000")
RELOAD = os.getenv("TW_RELOAD", "false").lower() in ("1", "true", "yes")

# Comma-separated allowed origins; "*" for development
CORS_ORIGINS = [o.strip() for o in os.getenv("TW_CORS_ORIGINS", "*").split(",") if o.strip()]

# Built frontend served by the backend when present (single-server production deploy)
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"

# AI runs on Groq's free tier; without a key every feature falls back to heuristics
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_BASE_URL = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")

# How often the background scheduler pulls fresh articles (minutes)
FETCH_INTERVAL_MINUTES = int(os.getenv("TW_FETCH_INTERVAL", "30"))

# Email delivery (optional). Brevo's HTTPS API is preferred when a key is set —
# Render's free tier blocks outbound SMTP ports, so plain SMTP only works locally.
BREVO_API_KEY = os.getenv("BREVO_API_KEY", "")
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", SMTP_USER or "trendwatch@localhost")

# Per-source fetch limits keep requests polite and the DB lean
HN_LIMIT = 30
REDDIT_LIMIT = 25
DEVTO_LIMIT = 25
RSS_LIMIT = 20

REDDIT_SUBREDDITS = ["programming", "technology", "webdev", "MachineLearning"]

RSS_FEEDS = {
    "techcrunch": "https://techcrunch.com/feed/",
    "producthunt": "https://www.producthunt.com/feed",
}

USER_AGENT = "TrendWatchAI/0.1 (tech news aggregator; personal project)"
