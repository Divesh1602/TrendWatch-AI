import { useEffect, useState } from 'react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { api } from '../../api'
import { displayName } from '../lib/format'
import { SectionHeader } from './primitives'

// This week vs. last week, from the 7-day trend window.
function badge(t) {
  if (t.previous_mentions === 0) return { text: 'NEW', rising: true }
  const x = t.mentions / t.previous_mentions
  if (t.growth > 0) return { text: x >= 2 ? `${Math.round(x)}× up` : `+${Math.round(t.growth * 100)}%`, rising: true }
  return { text: `−${Math.abs(Math.round(t.growth * 100))}%`, rising: false }
}

function sentence(t) {
  const m = `${t.mentions} mention${t.mentions === 1 ? '' : 's'}`
  if (t.previous_mentions === 0) return `${m} this week — not covered at all the week before.`
  if (t.growth > 0) {
    const x = t.mentions / t.previous_mentions
    const scale = x >= 2 ? `~${Math.round(x)}× the coverage of` : `${Math.round(t.growth * 100)}% more than`
    return `${m} this week — ${scale} last week's ${t.previous_mentions}.`
  }
  return `Down to ${m} this week, from ${t.previous_mentions} before.`
}

function Lane({ title, icon: Icon, items, onSelect, emptyText }) {
  return (
    <div className="rounded-card border border-hairline bg-surface p-6">
      <div className="mb-4 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
        <Icon className="size-3.5" /> {title}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-faint">{emptyText}</p>
      ) : (
        <ul className="flex flex-col">
          {items.map((t) => {
            const b = badge(t)
            return (
              <li key={t.topic} className="border-t border-hairline first:border-t-0">
                <button onClick={() => onSelect?.(t.topic)} className="group w-full py-3 text-left">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-medium text-ink transition-colors group-hover:text-accent">
                      {displayName(t.topic)}
                    </span>
                    <span className={`tnum text-sm ${b.rising ? 'text-accent' : 'text-muted'}`}>{b.text}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">{sentence(t)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function WeeklyMovers({ onSelect }) {
  const [weekly, setWeekly] = useState([])

  useEffect(() => {
    api.trends(168).then(setWeekly).catch(() => {})
  }, [])

  if (!weekly.length) return null
  const meaningful = weekly.filter((t) => t.mentions + t.previous_mentions >= 3)
  const climbers = [...meaningful].sort((a, b) => b.growth - a.growth).filter((t) => t.growth > 0).slice(0, 5)
  const fallers = [...meaningful].sort((a, b) => a.growth - b.growth).filter((t) => t.growth < 0).slice(0, 5)
  if (!climbers.length && !fallers.length) return null
  const coldStart = meaningful.every((t) => t.previous_mentions === 0)

  return (
    <section>
      <SectionHeader eyebrow="This week vs. last week" title="Weekly movers" />
      {coldStart && (
        <p className="mb-5 rounded-control border border-hairline bg-surface-2 px-4 py-3 text-sm text-muted">
          Collection started under two weeks ago, so there's no “last week” to compare against yet —
          everything reads as new until two full weeks of data exist.
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <Lane
          title="Gaining attention"
          icon={TrendingUp}
          items={climbers}
          onSelect={onSelect}
          emptyText="Nothing gained meaningful coverage this week."
        />
        <Lane
          title="Losing attention"
          icon={TrendingDown}
          items={fallers}
          onSelect={onSelect}
          emptyText={coldStart ? 'Nothing can fall yet — see the note above.' : 'Nothing lost meaningful coverage. Quiet is normal.'}
        />
      </div>
    </section>
  )
}
