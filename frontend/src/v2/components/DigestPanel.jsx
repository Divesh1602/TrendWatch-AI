import { useEffect, useState } from 'react'
import { api } from '../../api'
import { Card } from './primitives'
import Markdown from './Markdown'

// The Briefing: an AI-written summary of the day's or week's headlines.
// With a `fixedPeriod`, it loads just that one (no toggle) — used to show the
// daily and weekly briefings side by side on the Digest page.
export default function DigestPanel({ fixedPeriod }) {
  const [period, setPeriod] = useState(fixedPeriod || 'daily')
  const [digest, setDigest] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    setDigest(null)
    api.digest(period).then(setDigest).catch(() => {}).finally(() => setLoading(false))
  }, [period])

  return (
    <Card className="flex flex-col p-7">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">The briefing</div>
          <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
            {period === 'daily' ? "Today's" : "This week's"} signal, summarized
          </h3>
        </div>
        {!fixedPeriod && (
          <div className="flex gap-1 rounded-full border border-hairline bg-surface-2 p-1">
            {['daily', 'weekly'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  period === p ? 'bg-grad font-medium text-white' : 'text-muted hover:text-ink'
                }`}
              >
                {p === 'daily' ? 'Today' : 'This week'}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && <p className="text-sm text-faint">Writing the briefing — the AI is reading the headlines…</p>}
      {digest && (
        <>
          <Markdown>{digest.content}</Markdown>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-faint">
            from {digest.article_count} articles · {new Date(digest.created_at).toLocaleString()}
          </p>
        </>
      )}
      {!loading && !digest && <p className="text-sm text-faint">The briefing isn't available right now — try again shortly.</p>}
    </Card>
  )
}
