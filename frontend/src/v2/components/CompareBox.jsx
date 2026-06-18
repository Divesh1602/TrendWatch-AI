import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { api } from '../../api'
import { displayName, growthPct, sentimentLabel } from '../lib/format'
import { Card } from './primitives'
import Markdown from './Markdown'
import MomentumChart from './MomentumChart'

// A themed combobox — replaces the native <datalist>, which renders as an
// unstyleable OS popup. Type to filter; click a row to choose.
function TopicField({ value, onChange, placeholder, options, disabled }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const term = value.trim().toLowerCase()
  const matches = (term ? options.filter((o) => o.includes(term)) : options).slice(0, 60)

  return (
    <div ref={ref} className="relative w-full">
      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        className="w-full rounded-control border border-hairline bg-surface-2 px-3.5 py-2.5 pr-9 text-sm text-ink placeholder:text-faint focus:border-hairline-strong focus:outline-none"
      />
      <ChevronDown
        className={`pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-faint transition-transform ${open ? 'rotate-180' : ''}`}
      />
      {open && matches.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-60 overflow-y-auto rounded-control border border-hairline-strong bg-surface p-1.5 shadow-xl">
          {matches.map((o) => (
            <button
              key={o}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(o)
                setOpen(false)
              }}
              className={`block w-full truncate rounded-lg px-3 py-1.5 text-left text-sm transition-colors hover:bg-surface-2 ${
                o === term ? 'text-accent' : 'text-muted hover:text-ink'
              }`}
            >
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const MATCHUPS = [
  ['react', 'svelte'],
  ['openai', 'anthropic'],
  ['aws', 'gcp'],
  ['python', 'javascript'],
  ['docker', 'kubernetes'],
]

function Side({ stats, history }) {
  const rising = stats.growth > 0
  return (
    <div className="rounded-card border border-hairline bg-surface-2 p-5">
      <h3 className="font-serif text-xl font-bold tracking-tight text-ink">{displayName(stats.topic)}</h3>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <span className="tnum text-muted">
          <span className="font-semibold text-ink">{stats.mentions}</span> /24h
        </span>
        <span className={`tnum ${rising ? 'text-accent' : 'text-caution'}`}>{growthPct(stats.growth)} growth</span>
        <span className="text-muted">{sentimentLabel(stats.sentiment)}</span>
      </div>
      <div className="mt-3">
        <MomentumChart history={history || []} height={120} rising={rising} />
      </div>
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

  const compare = async (x, y) => {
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
    <Card className="p-7">
      <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Head to head</div>
      <h3 className="font-serif text-2xl font-bold tracking-tight text-ink">Compare two technologies</h3>
      <p className="mt-2 font-serif text-sm italic text-muted">Buzz, momentum and mood side by side, with an AI verdict.</p>

      <form
        className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault()
          compare(a, b)
        }}
      >
        <TopicField value={a} onChange={setA} placeholder="react" options={allTopics} disabled={loading} />
        <span className="text-center font-mono text-xs uppercase text-faint">vs</span>
        <TopicField value={b} onChange={setB} placeholder="svelte" options={allTopics} disabled={loading} />
        <button
          type="submit"
          disabled={loading || !a.trim() || !b.trim()}
          className="bg-grad shrink-0 rounded-control px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
        >
          {loading ? '…' : 'Compare'}
        </button>
      </form>

      {!result && !loading && (
        <div className="mt-5">
          <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Classic matchups</div>
          <div className="flex flex-wrap gap-2">
            {MATCHUPS.map(([x, y]) => (
              <button
                key={`${x}-${y}`}
                onClick={() => compare(x, y)}
                className="rounded-full border border-hairline px-3 py-1.5 text-sm text-muted transition-colors hover:border-hairline-strong hover:text-ink"
              >
                {displayName(x)} vs {displayName(y)}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && <p className="mt-5 text-sm text-faint">Crunching both topics…</p>}
      {error && <p className="mt-4 text-sm text-caution">{error}</p>}

      {result && (
        <div className="mt-6 flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Side stats={result.a} history={result.history_a} />
            <Side stats={result.b} history={result.history_b} />
          </div>
          <div className="rounded-card border border-hairline bg-surface-2 p-5">
            <Markdown>{result.verdict}</Markdown>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-faint">
              AI verdict · based on today's coverage
            </p>
          </div>
        </div>
      )}
    </Card>
  )
}
