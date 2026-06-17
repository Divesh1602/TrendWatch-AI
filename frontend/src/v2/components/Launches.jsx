import { useState } from 'react'
import { ArrowUpRight, MessageCircle, Sparkles } from 'lucide-react'
import { relativeTime } from '../lib/format'
import { Card, SectionHeader } from './primitives'
import Modal from './Modal'
import ChatBox from './ChatBox'
import TopicImage from './TopicImage'

const CATEGORY_LABEL = {
  'ai-model': 'AI model',
  'dev-tool': 'Dev tool',
  framework: 'Framework',
  library: 'Library',
  app: 'App',
  hardware: 'Hardware',
  platform: 'Platform',
  other: 'New',
}

function DiscoveryChat({ discovery, onClose }) {
  return (
    <Modal eyebrow="New launch — chat" title={discovery.name} onClose={onClose}>
      {discovery.description && <p className="mb-4 text-sm text-muted">{discovery.description}</p>}
      <ChatBox
        discoveryId={discovery.id}
        suggestions={[
          'What problem does this solve?',
          'How is this different from what already exists?',
          'Who should try this?',
        ]}
      />
    </Modal>
  )
}

// The spotlight: the newest launch, given room to breathe.
function FeaturedLaunch({ d, onChat }) {
  return (
    <div className="group grid overflow-hidden rounded-card border border-hairline bg-surface lg:grid-cols-2">
      <a href={d.url} target="_blank" rel="noreferrer" className="relative block">
        <TopicImage category={d.category} className="h-60 w-full lg:h-full" />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/90 backdrop-blur">
          <Sparkles className="size-3" /> Newest launch
        </span>
      </a>
      <div className="flex flex-col justify-center gap-4 p-8 lg:p-10">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          {CATEGORY_LABEL[d.category] || 'New'}
        </span>
        <a
          href={d.url}
          target="_blank"
          rel="noreferrer"
          className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink transition-colors hover:text-accent"
        >
          {d.name}
          <ArrowUpRight className="ml-1 inline size-5 opacity-50" />
        </a>
        {d.description && <p className="text-base italic text-muted">“{d.description}”</p>}
        {d.summary && <p className="line-clamp-4 text-sm leading-relaxed text-muted">{d.summary}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <button
            onClick={() => onChat(d)}
            className="bg-grad inline-flex items-center gap-2 rounded-control px-4 py-2 text-sm font-medium text-white"
          >
            <MessageCircle className="size-4" /> Ask AI
          </button>
          <span className="font-mono text-[11px] uppercase tracking-wider text-faint">
            {d.source} · {relativeTime(d.first_seen)}
          </span>
        </div>
      </div>
    </div>
  )
}

function LaunchCard({ d, onChat }) {
  return (
    <Card className="group flex flex-col overflow-hidden">
      <a href={d.url} target="_blank" rel="noreferrer" className="relative block">
        <TopicImage category={d.category} className="h-40 w-full" />
        <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white/85 backdrop-blur">
          {CATEGORY_LABEL[d.category] || 'New'}
        </span>
        <h3 className="absolute bottom-3 left-4 right-4 truncate font-display text-xl font-semibold tracking-tight text-white drop-shadow-lg">
          {d.name}
          <ArrowUpRight className="ml-1 inline size-4 opacity-0 transition-opacity group-hover:opacity-100" />
        </h3>
      </a>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {d.description && <p className="text-sm italic text-muted">“{d.description}”</p>}
        {d.summary && <p className="line-clamp-3 text-sm leading-relaxed text-muted">{d.summary}</p>}
        <div className="mt-auto flex items-center justify-between border-t border-hairline pt-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-faint">
            {d.source} · {relativeTime(d.first_seen)}
          </span>
          <button
            onClick={() => onChat(d)}
            className="flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-accent"
          >
            <MessageCircle className="size-3.5" /> Ask AI
          </button>
        </div>
      </div>
    </Card>
  )
}

export default function Launches({ discoveries = [] }) {
  const [category, setCategory] = useState('all')
  const [chatFor, setChatFor] = useState(null)
  const present = [...new Set(discoveries.map((d) => d.category))]
  const filtered = category === 'all' ? discoveries : discoveries.filter((d) => d.category === category)
  const [featured, ...rest] = filtered

  return (
    <section>
      <SectionHeader eyebrow="Fresh off the press" title="New launches" />
      <p className="-mt-3 mb-6 max-w-2xl text-sm leading-relaxed text-muted">
        Brand-new tools, apps and AI models spotted being introduced in the last two weeks. Open one
        to read the announcement, or ask the AI about it.
      </p>

      {present.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            onClick={() => setCategory('all')}
            className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
              category === 'all' ? 'bg-grad font-medium text-white' : 'border border-hairline text-muted hover:text-ink'
            }`}
          >
            All ({discoveries.length})
          </button>
          {present.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                category === c ? 'bg-grad font-medium text-white' : 'border border-hairline text-muted hover:text-ink'
              }`}
            >
              {CATEGORY_LABEL[c] || 'New'} ({discoveries.filter((d) => d.category === c).length})
            </button>
          ))}
        </div>
      )}

      {discoveries.length === 0 ? (
        <p className="text-sm text-faint">No new launches detected yet — refresh to scan the latest headlines.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {featured && <FeaturedLaunch d={featured} onChat={setChatFor} />}
          {rest.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((d) => (
                <LaunchCard key={d.id} d={d} onChat={setChatFor} />
              ))}
            </div>
          )}
        </div>
      )}

      {chatFor && <DiscoveryChat discovery={chatFor} onClose={() => setChatFor(null)} />}
    </section>
  )
}
