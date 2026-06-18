import { useState } from 'react'
import { Search } from 'lucide-react'
import { api } from '../../api'
import { displayName } from '../lib/format'
import Modal from './Modal'
import Markdown from './Markdown'

const EXAMPLES = ['gpt-5', 'react server components', 'rust in the kernel', 'quantum computing']

// "Ask anything" — scans the article index and the live web, then the AI writes
// a source-cited briefing. Opened from the topbar / ⌘K.
export default function ResearchModal({ onClose, trends = [] }) {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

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
      setError('Research failed — try again in a moment.')
    } finally {
      setLoading(false)
    }
  }

  const trending = trends.slice(0, 6)

  return (
    <Modal
      eyebrow="Research desk"
      title="Ask anything in tech"
      size="xl"
      onClose={onClose}
      footer={
        result ? (result.cached ? 'updated within the last 30 minutes' : 'fresh from the web · just now') : null
      }
    >
      <form
        className="flex items-center gap-2 rounded-control border border-hairline bg-surface-2 px-3.5 py-2.5 focus-within:border-hairline-strong"
        onSubmit={(e) => {
          e.preventDefault()
          run()
        }}
      >
        <Search className="size-4 text-faint" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. claude, gpt-5, rust in the kernel…"
          disabled={loading}
          className="w-full bg-transparent text-sm text-ink placeholder:text-faint focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || query.trim().length < 2}
          className="bg-grad shrink-0 rounded-lg px-4 py-1.5 text-sm font-medium text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors hover:bg-grad-strong"
        >
          {loading ? 'Working…' : 'Research'}
        </button>
      </form>

      {!result && !loading && (
        <div className="mt-6">
          <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
            Hot right now — one click to research
          </div>
          <div className="flex flex-wrap gap-2">
            {trending.map((t) => (
              <button
                key={t.topic}
                onClick={() => run(t.topic)}
                className="rounded-full border border-hairline px-3 py-1.5 text-sm text-muted transition-colors hover:border-hairline-strong hover:text-ink"
              >
                {displayName(t.topic)}
              </button>
            ))}
            {EXAMPLES.map((e) => (
              <button
                key={e}
                onClick={() => run(e)}
                className="rounded-full border border-hairline px-3 py-1.5 text-sm text-muted transition-colors hover:border-hairline-strong hover:text-ink"
              >
                {e}
              </button>
            ))}
          </div>
          <p className="mt-6 text-sm leading-relaxed text-faint">
            We search the article index plus live Hacker News and Google News, the AI reads only
            real sources, and you get a plain-language briefing with numbered citations.
          </p>
        </div>
      )}

      {loading && (
        <p className="mt-8 text-center text-sm text-faint">
          📡 Scanning the live web for “{query}” and writing your briefing — usually under 15 seconds…
        </p>
      )}
      {error && <p className="mt-4 text-sm text-caution">{error}</p>}

      {result && (
        <div className="mt-6">
          <Markdown>{result.article}</Markdown>
          {result.sources?.length > 0 && (
            <div className="mt-6 border-t border-hairline pt-5">
              <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
                Sources ({result.sources.length})
              </div>
              <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm marker:text-faint">
                {result.sources.map((s, i) => (
                  <li key={i}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-ink transition-colors hover:text-accent"
                    >
                      {s.title}
                    </a>
                    <span className="ml-2 font-mono text-[11px] uppercase tracking-wider text-faint">
                      {s.source}
                      {s.published ? ` · ${new Date(s.published).toLocaleDateString()}` : ''}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
