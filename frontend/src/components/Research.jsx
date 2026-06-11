import { useEffect, useState } from 'react'
import { api } from '../api'
import { renderMarkdown } from '../markdown.js'
import { displayName } from './TrendGrid.jsx'
import CompareBox from './CompareBox.jsx'

const EXAMPLES = ['gpt-5', 'react server components', 'rust in the kernel', 'quantum computing']

const STATUS_ICON = { hot: '🔥', rising: '📈', cooling: '📉', steady: '➖' }

export default function Research() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [trending, setTrending] = useState([])

  useEffect(() => {
    api.trends().then((t) => setTrending(t.slice(0, 6))).catch(() => {})
  }, [])

  const run = async (q) => {
    const term = (q ?? query).trim()
    if (!term || loading) return
    setQuery(term)
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      setResult(await api.research(term))
    } catch {
      setError('Research failed — please try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="section">
      <div className="research-layout">
        <div className="research-col">
        <div className="panel research-panel">
          <div className="panel-head">
            <h2>🔎 Research desk</h2>
          </div>
          <p className="panel-explain">
            Ask about <strong>anything</strong> in tech — even if it's not on our radar. We scan
            our index <em>and</em> the live web, then the AI writes you a source-cited briefing.
          </p>
          <form className="research-bar" onSubmit={(e) => { e.preventDefault(); run() }}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. claude, gpt-5, rust in the kernel…"
              disabled={loading}
            />
            <button type="submit" className="btn" disabled={loading || query.trim().length < 2}>
              {loading ? 'Working…' : 'Research'}
            </button>
          </form>

          {!result && !loading && (
            <>
              <span className="why-label">Hot right now — one click to research</span>
              <div className="chat-suggestions">
                {trending.map((t) => (
                  <button key={t.topic} onClick={() => run(t.topic)}>
                    {STATUS_ICON[t.status] || '➖'} {displayName(t.topic)}
                  </button>
                ))}
                {EXAMPLES.map((e) => (
                  <button key={e} onClick={() => run(e)}>{e}</button>
                ))}
              </div>

              <div className="how-steps">
                <div className="how-step">
                  <span className="how-num">1</span>
                  <div><b>We search everywhere</b><p>our article index + live Hacker News & Google News</p></div>
                </div>
                <div className="how-step">
                  <span className="how-num">2</span>
                  <div><b>The AI reads it all</b><p>only facts from real sources — nothing invented</p></div>
                </div>
                <div className="how-step">
                  <span className="how-num">3</span>
                  <div><b>You get a briefing</b><p>plain-language article with numbered citations</p></div>
                </div>
              </div>
            </>
          )}

          {loading && (
            <div className="empty-note">
              📡 Scanning the live web for “{query}” and writing your briefing — usually under 15 seconds…
            </div>
          )}
          {error && <div className="banner error">{error}</div>}
        </div>

        {result && (
          <div className="panel research-article">
            <div className="digest-body" dangerouslySetInnerHTML={renderMarkdown(result.article)} />
            <p className="digest-stamp">
              {result.cached ? 'updated within the last 30 minutes' : 'fresh from the web · just now'}
            </p>
          </div>
        )}
        {result && result.sources.length > 0 && (
          <div className="panel research-sources">
            <span className="why-label">Sources ({result.sources.length})</span>
            <ol className="sources-list">
              {result.sources.map((s, i) => (
                <li key={i}>
                  <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                  <span className="driver-meta">
                    {s.source}
                    {s.published ? ` · ${new Date(s.published).toLocaleDateString()}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
        </div>

        <CompareBox />
      </div>
    </section>
  )
}
