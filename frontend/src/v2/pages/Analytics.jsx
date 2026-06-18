import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../../api'
import { displayName, growthPct, sentimentLabel, statusMeta } from '../lib/format'
import { Card, PageMasthead, StatNumber } from '../components/primitives'
import MomentumChart from '../components/MomentumChart'
import CompareBox from '../components/CompareBox'
import WeeklyMovers from '../components/WeeklyMovers'

function FieldOverview({ trends }) {
  const [topic, setTopic] = useState(trends[0]?.topic)
  const [history, setHistory] = useState(null)
  const current = trends.find((t) => t.topic === topic) || trends[0]

  useEffect(() => {
    if (!current) return
    setHistory(null)
    api.trendHistory(current.topic, 14).then(setHistory).catch(() => {})
  }, [current?.topic])

  if (!current) return null
  const meta = statusMeta(current.status)

  return (
    <Card className="p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Momentum overview</div>
          <h3 className="mt-1 font-serif text-2xl font-bold tracking-tight text-ink">
            {displayName(current.topic)} · last 14 days
          </h3>
        </div>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="rounded-control border border-hairline bg-surface-2 px-3 py-2 text-sm text-ink focus:border-hairline-strong focus:outline-none"
        >
          {trends.map((t) => (
            <option key={t.topic} value={t.topic}>
              {displayName(t.topic)}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatNumber value={current.mentions} label="mentions / 24h" />
        <StatNumber value={growthPct(current.growth)} label="growth" accent={meta.rising} />
        <StatNumber value={sentimentLabel(current.sentiment).split(' ')[0]} label="sentiment" />
        <StatNumber value={Math.round(current.hype_score)} label="hype score" />
      </div>

      <MomentumChart history={history || []} height={300} rising={meta.rising} />
    </Card>
  )
}

export default function Analytics() {
  const { trends, loading, openTopic } = useOutletContext()

  if (loading && !trends.length) {
    return <div className="py-32 text-center text-sm text-faint">Loading analytics…</div>
  }

  return (
    <div className="v2-rise flex flex-col gap-16">
      <section className="flex flex-col gap-7">
        <PageMasthead
          kicker="Section — The Numbers"
          title="Analytics"
          dek="Momentum, growth and mood read off the raw signal — fourteen days at a glance."
        />
        <FieldOverview trends={trends} />
      </section>

      <CompareBox />

      <WeeklyMovers onSelect={openTopic} />
    </div>
  )
}
