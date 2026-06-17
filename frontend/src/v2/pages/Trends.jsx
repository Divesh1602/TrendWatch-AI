import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Search } from 'lucide-react'
import { displayName, statusMeta } from '../lib/format'
import { SectionHeader } from '../components/primitives'
import TrendCard from '../components/TrendCard'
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

export default function Trends() {
  const { trends, loading, openTopic } = useOutletContext()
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

  return (
    <div className="v2-rise flex flex-col gap-16">
      <section className="flex flex-col gap-7">
        <SectionHeader eyebrow="Explore & discover" title="Trends" />

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 rounded-control border border-hairline bg-surface px-3.5 py-2.5 lg:w-72">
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
                  'rounded-full px-3.5 py-1.5 text-sm transition-colors',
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

        <div className="flex items-center gap-2">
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

        {loading && !trends.length ? (
          <div className="py-24 text-center text-sm text-faint">Loading trends…</div>
        ) : filtered.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
              <TrendCard key={t.topic} trend={t} onOpen={openTopic} />
            ))}
          </div>
        ) : (
          <div className="py-24 text-center text-sm text-faint">
            Nothing matches “{query}”. Try a broader search or clear the filter.
          </div>
        )}
      </section>

      <WeeklyMovers onSelect={openTopic} />
    </div>
  )
}
