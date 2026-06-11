import { useState } from 'react'

const SOURCE_LABELS = {
  hackernews: 'Hacker News',
  reddit: 'Reddit',
  devto: 'dev.to',
  techcrunch: 'TechCrunch',
  producthunt: 'Product Hunt',
}

function moodDot(s) {
  if (s > 0.2) return <span className="mood-dot pos">positive coverage</span>
  if (s < -0.2) return <span className="mood-dot neg">negative coverage</span>
  return <span className="mood-dot">neutral coverage</span>
}

export default function ArticleFeed({ articles, onTopic }) {
  const [source, setSource] = useState('all')
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const filtered = articles
    .filter((a) => source === 'all' || a.source === source)
    .filter((a) => !q || a.title.toLowerCase().includes(q) || (a.ai_summary || '').toLowerCase().includes(q))

  return (
    <section className="panel feed">
      <div className="panel-head">
        <h2>The Wire</h2>
        <select value={source} onChange={(e) => setSource(e.target.value)} title="Filter by source">
          <option value="all">All sources</option>
          {Object.entries(SOURCE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>
      <p className="panel-explain">
        The latest stories, biggest first. Under each headline, our AI explains
        what it means in plain words — no jargon required.
      </p>
      <input
        className="search-input"
        type="search"
        placeholder="🔎 Search the headlines…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="article-list">
        {filtered.slice(0, 40).map((a) => (
          <li key={a.id}>
            <a className="headline" href={a.url} target="_blank" rel="noreferrer">{a.title}</a>
            {a.ai_summary && (
              <p className="plain-words">
                <span className="pw-label">In plain words</span>
                {a.ai_summary}
              </p>
            )}
            <div className="article-meta">
              <span className="source-tag">{SOURCE_LABELS[a.source] || a.source}</span>
              {a.score > 0 && <span>▲ {a.score} points</span>}
              {a.comments > 0 && <span>{a.comments} comments</span>}
              {moodDot(a.sentiment)}
              {a.topics && a.topics.split(',').slice(0, 3).map((t) => (
                <button
                  key={t}
                  className="topic-tag clickable"
                  title={`Open the ${t} breakdown`}
                  onClick={() => onTopic && onTopic(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </li>
        ))}
        {filtered.length === 0 && <p className="muted">No articles from this source yet.</p>}
      </ul>
    </section>
  )
}
