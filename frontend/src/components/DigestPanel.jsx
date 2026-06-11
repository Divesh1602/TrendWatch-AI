import { useEffect, useState } from 'react'
import { api } from '../api'
import { renderMarkdown } from '../markdown.js'

export default function DigestPanel() {
  const [period, setPeriod] = useState('daily')
  const [digest, setDigest] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    setDigest(null)
    api.digest(period)
      .then(setDigest)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [period])

  return (
    <section className="panel digest">
      <div className="panel-head">
        <h2>The Briefing</h2>
        <div className="toggle">
          <button className={period === 'daily' ? 'active' : ''} onClick={() => setPeriod('daily')}>Today</button>
          <button className={period === 'weekly' ? 'active' : ''} onClick={() => setPeriod('weekly')}>This week</button>
        </div>
      </div>
      <p className="panel-explain">
        Our AI reads {period === 'daily' ? "today's" : "this week's"} headlines and writes
        the short version — the trends that matter and where they're heading.
      </p>
      {loading && <p className="muted">Writing the briefing… (the AI is reading the headlines)</p>}
      {digest && (
        <>
          <div className="digest-body" dangerouslySetInnerHTML={renderMarkdown(digest.content)} />
          <p className="digest-stamp">
            from {digest.article_count} articles · {new Date(digest.created_at).toLocaleString()}
          </p>
        </>
      )}
      {!loading && !digest && <p className="muted">The briefing isn't available right now — try again shortly.</p>}
    </section>
  )
}
