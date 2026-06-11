import { useEffect, useState } from 'react'
import { api } from '../api'
import { displayName } from './TrendGrid.jsx'

function moverBadge(t) {
  if (t.previous_mentions === 0) return { text: 'NEW', cls: 'rising' }
  const x = t.mentions / t.previous_mentions
  if (t.growth > 0) {
    return { text: x >= 2 ? `${Math.round(x)}× up` : `+${Math.round(t.growth * 100)}%`, cls: 'rising' }
  }
  return { text: `−${Math.abs(Math.round(t.growth * 100))}%`, cls: 'cooling' }
}

function moverSentence(t) {
  const m = `${t.mentions} mention${t.mentions === 1 ? '' : 's'}`
  if (t.previous_mentions === 0) {
    return `Appeared in ${m} this week — it wasn't being covered at all the week before.`
  }
  if (t.growth > 0) {
    const x = t.mentions / t.previous_mentions
    const scale = x >= 2 ? `about ${Math.round(x)}× the coverage of` : `${Math.round(t.growth * 100)}% more coverage than`
    return `${m} this week — ${scale} last week's ${t.previous_mentions}.`
  }
  return `Coverage dropped to ${m} this week, from ${t.previous_mentions} the week before.`
}

function MoverList({ title, icon, items, onSelect, emptyText }) {
  return (
    <div className="mover-col">
      <span className="why-label">{icon} {title}</span>
      {items.length === 0 && <p className="muted">{emptyText}</p>}
      {items.map((t) => {
        const badge = moverBadge(t)
        return (
          <button
            key={t.topic}
            className="mover-item"
            onClick={() => onSelect(t.topic)}
            title={`See why — full ${displayName(t.topic)} breakdown`}
          >
            <span className="mover-top">
              <span className="row-name">{displayName(t.topic)}</span>
              <span className={`badge ${badge.cls}`}>{badge.text}</span>
            </span>
            <span className="mover-sentence">{moverSentence(t)}</span>
          </button>
        )
      })}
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

  // If nothing has last-week data yet, the comparison is running on a young database
  const coldStart = meaningful.every((t) => t.previous_mentions === 0)

  return (
    <div className="movers panel">
      <div className="section-head">
        <span className="kicker">This week vs last week</span>
      </div>
      <p className="panel-explain">
        How often each topic appeared in tech headlines over the last 7 days, compared
        with the 7 days before. Click a topic for the full story.
      </p>
      {coldStart && (
        <p className="cold-note">
          ⓘ We started collecting news less than two weeks ago, so there's no "last week"
          to compare against yet — everything shows as new. This becomes a real
          comparison once two full weeks of data exist.
        </p>
      )}
      <div className="movers-grid">
        <MoverList
          title="Gaining attention" icon="📈" items={climbers} onSelect={onSelect}
          emptyText="Nothing gained meaningful coverage this week."
        />
        <MoverList
          title="Losing attention" icon="📉" items={fallers} onSelect={onSelect}
          emptyText={coldStart
            ? 'Nothing can fall yet — see the note above.'
            : 'Nothing lost meaningful coverage this week. Quiet is normal.'}
        />
      </div>
    </div>
  )
}
