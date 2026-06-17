// A quiet ticker of secondary movers that runs beneath the hero chart — the
// "tape" half of the signature. Doubled items make the scroll seamless.

import { TrendingDown, TrendingUp } from 'lucide-react'
import { displayName, statusMeta } from '../lib/format'

function TapeItem({ trend, onSelect }) {
  const meta = statusMeta(trend.status)
  const Arrow = meta.rising ? TrendingUp : TrendingDown
  return (
    <button
      onClick={() => onSelect?.(trend.topic)}
      className="group flex shrink-0 items-center gap-2 px-5 focus-visible:outline-none"
    >
      <span className="text-sm text-muted transition-colors group-hover:text-ink">
        {displayName(trend.topic)}
      </span>
      <Arrow className={`size-3.5 ${meta.rising ? 'text-accent' : 'text-faint'}`} />
    </button>
  )
}

export default function MomentumTape({ trends = [], onSelect }) {
  const items = trends.slice(0, 12)
  if (!items.length) return null
  const doubled = [...items, ...items]

  return (
    <div className="relative overflow-hidden border-t border-hairline py-3">
      <div className="tape-track">
        {doubled.map((t, i) => (
          <TapeItem key={`${t.topic}-${i}`} trend={t} onSelect={onSelect} />
        ))}
      </div>
      {/* Fade the edges so the loop seam never shows. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-atmosphere to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-atmosphere to-transparent" />
    </div>
  )
}
