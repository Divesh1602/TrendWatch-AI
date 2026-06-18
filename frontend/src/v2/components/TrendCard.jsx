import { ArrowUpRight } from 'lucide-react'
import { displayName, sentimentLabel, statusMeta } from '../lib/format'
import { Card, StatusPill } from './primitives'
import TopicImage from './TopicImage'

// An image-led technology card: a curated topic photo, the qualitative status,
// and a way in. The hard numbers (mentions, growth, momentum) live in the
// deep-dive modal and Analytics — the card stays visual and uncluttered.
export default function TrendCard({ trend, onOpen }) {
  const meta = statusMeta(trend.status)

  return (
    <Card
      as="button"
      interactive
      onClick={() => onOpen?.(trend.topic)}
      className="group flex w-full flex-col overflow-hidden text-left"
    >
      <div className="relative">
        <TopicImage topic={trend.topic} className="h-48 w-full" />
        <div className="absolute right-3 top-3">
          <StatusPill rising={meta.rising} label={meta.short} />
        </div>
        <h3 className="absolute bottom-3 left-4 font-serif text-2xl font-bold tracking-tight text-white drop-shadow-lg">
          {displayName(trend.topic)}
        </h3>
      </div>

      <div className="flex items-center justify-between p-5">
        <span className="font-serif text-sm italic text-muted">{sentimentLabel(trend.sentiment)} sentiment</span>
        <span className="flex items-center gap-1 text-sm text-muted transition-colors group-hover:text-ink">
          View analysis <ArrowUpRight className="size-3.5" />
        </span>
      </div>
    </Card>
  )
}
