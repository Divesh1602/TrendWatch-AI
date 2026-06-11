# 📡 TrendWatch AI

Tech trend radar that aggregates news from **Hacker News, Reddit, dev.to, TechCrunch and Product Hunt**, then uses an **LLM (Groq free tier)** to generate daily/weekly digests, score sentiment, and send smart alerts about the tech you track. No accounts, no auth — just run it.

## Stack

- **Backend:** Python 3.12, FastAPI, SQLAlchemy (SQLite locally, Postgres in production), httpx, feedparser
- **AI:** Groq (free API tier), with automatic heuristic fallback when no key is set
- **Frontend:** React 18 + Vite, zero UI dependencies

## Quick start

```bash
# backend (Makefile lives in backend/) — activate your virtualenv first
cd backend
python3 -m venv trendwatch && source trendwatch/bin/activate   # or any env you like
make setup    # installs dependencies into the active env + creates .env
make run      # API on port 8000  (make dev for auto-reload)

# frontend (separate terminal)
cd frontend
npm install
npm run dev   # http://localhost:5173
```

### 1. AI key (optional but recommended)

```bash
cd backend
cp .env.example .env
# get a free key at https://console.groq.com/keys and set GROQ_API_KEY in .env
```

Without a key the app still works in heuristic mode (keyword-lexicon sentiment + template digests); AI summaries, insights, chat and research need the key.

### 2. Backend without make

```bash
cd backend                          # with your virtualenv activated
pip install -r requirements.txt
python main.py                      # TW_RELOAD=true for auto-reload
```

API docs: http://localhost:8000/docs — the Vite dev server proxies `/api` to the backend.

## How it works

1. A background scheduler (every 30 min, configurable via `TW_FETCH_INTERVAL`) pulls fresh articles from all sources concurrently. You can also trigger it with the **Refresh sources** button or `POST /api/refresh`.
2. Each new article is matched against ~50 tracked tech topics and scored for sentiment (−1 to +1) by the LLM in batches (lexicon fallback offline).
3. **Trends** compare each topic's mentions and sentiment in the last 24h vs the previous 24h → growth %, hype score, and a status: 🔥 hot / 📈 rising / 📉 cooling / ➖ steady.
4. **Digests** (daily/weekly) are LLM-written summaries of the top headlines, cached for 6h/24h.
5. **Smart alerts**: pick your tech stack in the UI (stored in localStorage); the app tells you when your stack is heating up or cooling down.

## API overview

| Endpoint | Description |
|---|---|
| `GET /api/health` | Article count + AI status |
| `POST /api/refresh` | Fetch all sources now |
| `GET /api/articles?source=&topic=&hours=&limit=` | Filtered article feed |
| `GET /api/trends?window_hours=24` | Ranked topic trends |
| `GET /api/trends/{topic}?days=7` | Daily history for sentiment/mention graphs |
| `GET /api/digest?period=daily\|weekly` | AI digest (add `&force=true` to regenerate) |
| `GET /api/discoveries?days=14&category=` | Newly introduced technologies (launch detection) |
| `GET /api/notifications?topics=react,rust` | Smart alerts for a tracked stack |
| `GET /api/stack-report?topics=react,rust` | AI health report card for your stack |
| `GET /api/compare?a=react&b=svelte` | Head-to-head stats + AI verdict |
| `GET/POST/DELETE /api/custom-topics` | Track your own keywords (with 14-day backfill) |
| `GET/POST/DELETE /api/subscriptions` + `POST /{id}/send` | Daily digest by email (needs `BREVO_API_KEY`, or SMTP config for local dev) |
| `GET /api/research?q=...` | Live web research briefing on any query |
| `GET /api/topics` | All trackable topics |

## Configuration (env vars)

Set these in the environment or in `backend/.env` (see `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `GROQ_API_KEY` | _(empty)_ | Enables Groq — free key from console.groq.com |
| `GROQ_MODEL` | `llama-3.1-8b-instant` | Groq model (`llama-3.3-70b-versatile` for better digests) |
| `TW_FETCH_INTERVAL` | `30` | Minutes between scheduled fetches |
| `TW_DATABASE_URL` | `sqlite:///backend/trendwatch.db` | Database |
| `TW_HOST` / `TW_PORT` | `0.0.0.0` / `8000` | Server bind address |
| `TW_RELOAD` | `false` | Auto-reload on code changes (dev only) |
| `BREVO_API_KEY` | _(empty)_ | Email via Brevo's HTTPS API (free 300/day) — required on Render, whose free tier blocks outbound SMTP |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | _(empty)_ | Plain SMTP email — local dev fallback when no Brevo key is set. `SMTP_FROM` is also the Brevo sender address |

## Production deployment (100% free tools)

The backend serves the built frontend itself — one server, one port, no Docker needed:

```bash
cd frontend && npm run build      # outputs frontend/dist
cd ../backend && make run         # serves UI + API on :8000
```

**Free stack: [Neon](https://neon.tech) (Postgres) + [Render](https://render.com) (hosting) + [Groq](https://console.groq.com) (AI):**

1. **Database** — create a free Neon project, copy the connection string
   (`postgresql://...?sslmode=require`). Locally the app uses SQLite automatically;
   in production set `TW_DATABASE_URL` to the Neon URL and the schema is created
   on first boot. Supabase or Render's free Postgres work the same way.
2. **Hosting** — push the repo to GitHub, then on Render: *New → Blueprint* → pick the
   repo. The included `render.yaml` builds the frontend, installs the backend, and
   starts the server; it prompts you for `TW_DATABASE_URL` and `GROQ_API_KEY`.
3. **Keep it awake** — Render's free tier sleeps after ~15 min idle, which also pauses
   the news-fetching scheduler. Point a free [UptimeRobot](https://uptimerobot.com)
   monitor at `https://your-app.onrender.com/api/health` every 10 minutes to keep
   fetching and digest delivery running.

Notes: run a single server process — the in-process scheduler must not be duplicated
across workers. Set `TW_CORS_ORIGINS` to your domain instead of `*` if you ever serve
the frontend from a different origin.

## Notes

- Twitter/X is omitted: it has no free API tier. The architecture makes adding a source trivial — drop a new module in `backend/app/fetchers/` returning the common article dict and register it in `fetchers/__init__.py`.
- Product Hunt and TechCrunch are consumed via their public RSS feeds (no API keys needed).
