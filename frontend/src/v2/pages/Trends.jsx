import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, Search } from 'lucide-react'
import {
  compactNumber,
  displayName,
  growthPct,
  momentum,
  sentimentLabel,
  statusMeta,
} from '../lib/format'
import { PageMasthead, SectionBar } from '../components/primitives'
import WeeklyMovers from '../components/WeeklyMovers'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'rising', label: 'Rising' },
  { id: 'hot', label: 'On fire' },
  { id: 'cooling', label: 'Cooling' },
  { id: 'steady', label: 'Steady' },
]

const SORTS = {
  buzz: { label: 'Buzz', fn: (a, b) => b.hype_score - a.hype_score },
  growth: { label: 'Growth', fn: (a, b) => b.growth - a.growth },
  mood: { label: 'Best mood', fn: (a, b) => b.sentiment - a.sentiment },
  gloom: { label: 'Worst mood', fn: (a, b) => a.sentiment - b.sentiment },
}

function Stat({ label, value }) {
  return (
    <div className="px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.14em]">
      <span className="text-faint">{label}: </span>
      <span className="tnum font-semibold text-ink">{value}</span>
    </div>
  )
}

// All trends as a market-listings table — the "index" set in newsprint.
function TrendsTable({ rows, peers, onOpen }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-y-2 border-ink font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
            <th className="py-2 pr-3 text-left">#</th>
            <th className="py-2 pr-3 text-left">Technology</th>
            <th className="hidden py-2 pr-3 text-left sm:table-cell">Status</th>
            <th className="hidden py-2 pr-3 text-left md:table-cell">Sentiment</th>
            <th className="py-2 pr-3 text-right">24h</th>
            <th className="hidden py-2 pr-3 text-right sm:table-cell">Mentions</th>
            <th className="hidden py-2 text-left lg:table-cell">Momentum</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t, i) => {
            const meta = statusMeta(t.status)
            const up = t.growth >= 0
            const m = momentum(t, peers)
            return (
              <tr
                key={t.topic}
                onClick={() => onOpen(t.topic)}
                className="group cursor-pointer border-b border-hairline transition-colors hover:bg-surface-2"
              >
                <td className="tnum py-3 pr-3 align-middle font-mono text-xs text-faint">
                  {String(i + 1).padStart(2, '0')}
                </td>
                <td className="py-3 pr-3 align-middle">
                  <span className="font-serif text-lg font-semibold text-ink transition-colors group-hover:text-accent">
                    {displayName(t.topic)}
                  </span>
                </td>
                <td className="hidden py-3 pr-3 align-middle sm:table-cell">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">
                    <span className={`size-1.5 rounded-full ${meta.rising ? 'bg-grad' : 'bg-down'}`} />
                    {meta.short}
                  </span>
                </td>
                <td className="hidden py-3 pr-3 align-middle text-sm text-muted md:table-cell">
                  {sentimentLabel(t.sentiment)}
                </td>
                <td
                  className={`tnum py-3 pr-3 text-right align-middle text-sm font-medium ${
                    up ? 'text-accent' : 'text-[#dc2626]'
                  }`}
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    {growthPct(t.growth)}
                    {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  </span>
                </td>
                <td className="tnum hidden py-3 pr-3 text-right align-middle text-sm text-muted sm:table-cell">
                  {compactNumber(t.mentions)}
                </td>
                <td className="hidden py-3 align-middle lg:table-cell">
                  <div className="h-1 w-28 overflow-hidden rounded-full bg-hairline">
                    <div className="bg-grad h-full" style={{ width: `${Math.round(m * 100)}%` }} />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function MoversList({ title, items, empty, onOpen }) {
  return (
    <div>
      <div className="mb-3 border-b border-ink pb-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
        {title}
      </div>
      {items.length ? (
        <ul className="flex flex-col">
          {items.map((t) => {
            const up = t.growth >= 0
            return (
              <li key={t.topic} className="border-t border-hairline first:border-t-0">
                <button
                  onClick={() => onOpen(t.topic)}
                  className="group flex w-full items-center justify-between gap-3 py-2.5"
                >
                  <span className="truncate font-serif text-[15px] font-semibold text-ink transition-colors group-hover:text-accent">
                    {displayName(t.topic)}
                  </span>
                  <span
                    className={`tnum flex shrink-0 items-center gap-1 text-sm font-medium ${
                      up ? 'text-accent' : 'text-[#dc2626]'
                    }`}
                  >
                    {growthPct(t.growth)}
                    {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="font-serif text-sm italic text-faint">{empty}</p>
      )}
    </div>
  )
}

export default function Trends() {
  const { trends, discoveries, health, articles, loading, openTopic } = useOutletContext()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('buzz')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return trends
      .filter((t) => {
        if (filter === 'rising' && !statusMeta(t.status).rising) return false
        if (['hot', 'cooling', 'steady'].includes(filter) && t.status !== filter) return false
        if (q && !displayName(t.topic).toLowerCase().includes(q) && !t.topic.includes(q)) return false
        return true
      })
      .sort(SORTS[sort].fn)
  }, [trends, query, filter, sort])

  if (loading && !trends.length) {
    return <div className="py-32 text-center font-serif text-base italic text-faint">Pricing the index…</div>
  }

  const gainers = [...trends].filter((t) => t.growth > 0).sort((a, b) => b.growth - a.growth).slice(0, 5)
  const losers = [...trends].filter((t) => t.growth < 0).sort((a, b) => a.growth - b.growth).slice(0, 5)
  const score = trends.length
    ? (trends.reduce((s, t) => s + momentum(t, trends), 0) / trends.length * 100).toFixed(1)
    : '—'

  return (
    <div className="flex flex-col gap-10">
      {/* Masthead's bottom rule doubles as the top of the stats bar — one box, no stacked lines. */}
      <div>
        <PageMasthead
          kicker="Section — The Market Index"
          title="Trends"
          dek="Every technology under watch, ranked by momentum — gainers, losers, and the full index."
        />
        <div className="grid grid-cols-2 divide-x divide-hairline border-b-2 border-ink sm:grid-cols-4">
          <Stat label="Listed" value={trends.length} />
          <Stat label="Signals" value={health?.articles ?? articles.length} />
          <Stat label="Launches" value={discoveries.length} />
          <Stat label="Index score" value={score} />
        </div>
      </div>

      <section className="grid gap-8 lg:grid-cols-[1fr_300px] lg:gap-10">
        {/* The index table — the page's main act. */}
        <div className="min-w-0">
          <SectionBar>The Market Index</SectionBar>

          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 rounded-control border border-hairline bg-surface px-3.5 py-2 lg:w-60">
              <Search className="size-4 text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search technologies…"
                className="w-full bg-transparent text-sm text-ink placeholder:text-faint focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={[
                    'rounded-full px-3 py-1 text-sm transition-colors',
                    filter === f.id
                      ? 'bg-grad font-medium text-white'
                      : 'border border-hairline text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4 flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Sort</span>
            {Object.entries(SORTS).map(([k, s]) => (
              <button
                key={k}
                onClick={() => setSort(k)}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  sort === k ? 'text-accent' : 'text-muted hover:text-ink'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {filtered.length ? (
            <TrendsTable rows={filtered} peers={trends} onOpen={openTopic} />
          ) : (
            <div className="py-16 text-center font-serif text-sm italic text-faint">
              Nothing matches “{query}”. Try a broader search or clear the filter.
            </div>
          )}
        </div>

        {/* Movers rail — the markets-page leaderboard. */}
        <aside className="flex flex-col gap-8 lg:border-l lg:border-hairline lg:pl-8">
          <MoversList title="Today's gainers" items={gainers} empty="No upward movers today." onOpen={openTopic} />
          <MoversList title="Today's losers" items={losers} empty="No decliners today — quiet is normal." onOpen={openTopic} />
        </aside>
      </section>

      <WeeklyMovers onSelect={openTopic} />
    </div>
  )
}
