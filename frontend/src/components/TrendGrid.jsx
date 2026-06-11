import { useEffect, useState } from 'react'
import { api } from '../api'
import MiniBars from './MiniBars.jsx'

export const DISPLAY_NAMES = {
  ai: 'AI', llm: 'LLMs', aws: 'AWS', gcp: 'Google Cloud', 'c++': 'C++',
  nodejs: 'Node.js', nextjs: 'Next.js', vscode: 'VS Code', devops: 'DevOps',
  graphql: 'GraphQL', wasm: 'WebAssembly', rag: 'RAG', web3: 'Web3',
  openai: 'OpenAI', sqlite: 'SQLite', postgres: 'PostgreSQL', mongodb: 'MongoDB',
  fastapi: 'FastAPI', javascript: 'JavaScript', typescript: 'TypeScript',
  'machine-learning': 'Machine Learning', agents: 'AI Agents',
}

export const displayName = (topic) =>
  DISPLAY_NAMES[topic] || topic.charAt(0).toUpperCase() + topic.slice(1)

const STATUS_META = {
  hot: { label: 'On fire', cls: 'hot' },
  rising: { label: 'Rising', cls: 'rising' },
  cooling: { label: 'Cooling off', cls: 'cooling' },
  steady: { label: 'Steady', cls: 'steady' },
}

function moodWord(s) {
  if (s > 0.25) return { word: 'upbeat 😊', cls: 'pos' }
  if (s > 0.05) return { word: 'positive 🙂', cls: 'pos' }
  if (s < -0.25) return { word: 'negative 😟', cls: 'neg' }
  if (s < -0.05) return { word: 'wary 😕', cls: 'neg' }
  return { word: 'neutral 😐', cls: 'neu' }
}

function trendSentence(t) {
  const today = `${t.mentions} mention${t.mentions === 1 ? '' : 's'} today`
  if (t.previous_mentions === 0) {
    return <><strong>{today}</strong> — silent yesterday.</>
  }
  const pct = Math.abs(Math.round(t.growth * 100))
  if (t.growth > 0.05) return <><strong>{today}</strong>, up {pct}% from {t.previous_mentions}.</>
  if (t.growth < -0.05) return <><strong>{today}</strong>, down {pct}% from {t.previous_mentions}.</>
  return <><strong>{today}</strong> — same as yesterday.</>
}

function FeatureCard({ trend, onSelect }) {
  const [history, setHistory] = useState(null)
  const meta = STATUS_META[trend.status] || STATUS_META.steady
  const mood = moodWord(trend.sentiment)

  useEffect(() => {
    setHistory(null)
    api.trendHistory(trend.topic).then(setHistory).catch(() => {})
  }, [trend.topic])

  return (
    <article
      key={trend.topic}
      className={`trend-card trend-feature clickable ${meta.cls}`}
      onClick={() => onSelect(trend.topic)}
      title={`See why ${displayName(trend.topic)} is ${meta.label.toLowerCase()}`}
    >
      <div className="trend-top">
        <h3>{displayName(trend.topic)}</h3>
        <span className={`badge ${meta.cls}`}>{meta.label}</span>
      </div>
      {trend.headline && <p className="trend-headline">“{trend.headline}”</p>}
      <div className="trend-foot">
        <p className="trend-sentence">{trendSentence(trend)}</p>
        <span className={`mood ${mood.cls}`}>mood: {mood.word}</span>
      </div>
      {history && <MiniBars history={history} tall />}
      <span className="why-hint">see the full story →</span>
    </article>
  )
}

const SORTS = {
  buzz: { label: '🔥 buzz', fn: (a, b) => b.hype_score - a.hype_score },
  growth: { label: '📈 growth', fn: (a, b) => b.growth - a.growth },
  mood: { label: '🙂 best mood', fn: (a, b) => b.sentiment - a.sentiment },
  gloom: { label: '😟 worst mood', fn: (a, b) => a.sentiment - b.sentiment },
}

export default function TrendGrid({ trends, onSelect }) {
  const [sortBy, setSortBy] = useState('buzz')
  const [picked, setPicked] = useState(null)

  const sorted = [...trends].sort(SORTS[sortBy].fn).slice(0, 18)
  const current = sorted.find((t) => t.topic === picked) || sorted[0]

  return (
    <section className="section">
      <div className="section-head">
        <span className="kicker">№ 01 — Trend Radar</span>
        <h2>What everyone's talking about</h2>
        <div className="sort-row">
          {Object.entries(SORTS).map(([k, s]) => (
            <button key={k} className={sortBy === k ? 'active' : ''} onClick={() => setSortBy(k)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {!current ? (
        <div className="empty-note">
          Nothing here yet — press “Refresh” above and the radar will fill up.
        </div>
      ) : (
        <>
          <FeatureCard trend={current} onSelect={onSelect} />
          <div className="topic-picker">
            {sorted.map((t) => {
              const meta = STATUS_META[t.status] || STATUS_META.steady
              const active = t.topic === current.topic
              return (
                <button
                  key={t.topic}
                  className={`picker-chip ${active ? 'active' : ''}`}
                  onClick={() => setPicked(t.topic)}
                  title={`${displayName(t.topic)} — ${t.mentions} mentions today, ${meta.label.toLowerCase()}`}
                >
                  <span className={`row-dot ${meta.cls}`} />
                  {displayName(t.topic)}
                  <span className="picker-count">{t.mentions}</span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
