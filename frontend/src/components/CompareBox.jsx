import { useEffect, useState } from 'react'
import { api } from '../api'
import { renderMarkdown } from '../markdown.js'
import { displayName } from './TrendGrid.jsx'
import MentionChart from './MentionChart.jsx'

const MATCHUPS = [
  ['react', 'svelte'],
  ['openai', 'anthropic'],
  ['aws', 'gcp'],
  ['python', 'javascript'],
  ['docker', 'kubernetes'],
]

function SideStats({ stats, history }) {
  return (
    <div className="compare-side">
      <h3>{displayName(stats.topic)}</h3>
      <div className="compare-numbers">
        <span><strong>{stats.mentions}</strong> mentions/24h</span>
        <span className={stats.growth >= 0 ? 'pos' : 'neg'}>
          <strong>{stats.growth >= 0 ? '+' : ''}{Math.round(stats.growth * 100)}%</strong> growth
        </span>
        <span className={stats.sentiment >= 0.05 ? 'pos' : stats.sentiment <= -0.05 ? 'neg' : ''}>
          <strong>{stats.sentiment >= 0 ? '+' : ''}{stats.sentiment.toFixed(2)}</strong> mood
        </span>
      </div>
      <MentionChart history={history} compact />
    </div>
  )
}

export default function CompareBox() {
  const [allTopics, setAllTopics] = useState([])
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.topics().then((d) => setAllTopics(d.topics)).catch(() => {})
  }, [])

  const doCompare = async (x, y) => {
    if (!x.trim() || !y.trim() || loading) return
    setA(x)
    setB(y)
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      setResult(await api.compare(x.trim().toLowerCase(), y.trim().toLowerCase()))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="panel compare-panel">
      <div className="panel-head">
        <h2>⚔️ Head to head</h2>
      </div>
      <p className="panel-explain">
        Any two technologies — buzz, momentum and mood side by side, with an AI verdict.
      </p>
      <form className="research-bar compare-bar" onSubmit={(e) => { e.preventDefault(); doCompare(a, b) }}>
        <input list="compare-topics" value={a} onChange={(e) => setA(e.target.value)} placeholder="react" disabled={loading} />
        <span className="vs">vs</span>
        <input list="compare-topics" value={b} onChange={(e) => setB(e.target.value)} placeholder="svelte" disabled={loading} />
        <datalist id="compare-topics">
          {allTopics.map((t) => <option key={t} value={t} />)}
        </datalist>
        <button type="submit" className="btn" disabled={loading || !a.trim() || !b.trim()}>
          {loading ? '…' : 'Go'}
        </button>
      </form>

      {!result && !loading && (
        <>
          <span className="why-label">Classic matchups</span>
          <div className="chat-suggestions">
            {MATCHUPS.map(([x, y]) => (
              <button key={`${x}-${y}`} onClick={() => doCompare(x, y)}>
                {displayName(x)} vs {displayName(y)}
              </button>
            ))}
          </div>
        </>
      )}

      {loading && <p className="muted">Crunching both topics…</p>}
      {error && <div className="banner error">{error}</div>}

      {result && (
        <div className="compare-result">
          <div className="compare-grid">
            <SideStats stats={result.a} history={result.history_a} />
            <SideStats stats={result.b} history={result.history_b} />
          </div>
          <div className="digest-body" dangerouslySetInnerHTML={renderMarkdown(result.verdict)} />
          <p className="digest-stamp">AI verdict · based on today's coverage</p>
        </div>
      )}
    </div>
  )
}
