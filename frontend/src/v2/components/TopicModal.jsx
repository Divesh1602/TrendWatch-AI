import { useEffect, useState } from 'react'
import { api } from '../../api'
import { displayName, growthPct, sentimentLabel, statusMeta } from '../lib/format'
import Modal from './Modal'
import ChatBox from './ChatBox'
import MomentumChart from './MomentumChart'
import { StatusPill } from './primitives'

function Stat({ value, label, tone = 'ink' }) {
  const color = tone === 'up' ? 'text-accent' : tone === 'down' ? 'text-caution' : 'text-ink'
  return (
    <div className="rounded-control border border-hairline bg-surface-2 px-4 py-3">
      <div className={`tnum text-2xl font-semibold ${color}`}>{value}</div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  )
}

function Overview({ insight, history, rising }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={insight.mentions} label="mentions today" />
        <Stat value={insight.previous_mentions} label="yesterday" />
        <Stat value={growthPct(insight.growth)} label="change" tone={insight.growth >= 0 ? 'up' : 'down'} />
        <Stat
          value={sentimentLabel(insight.sentiment).split(' ')[0]}
          label="coverage mood"
          tone={insight.sentiment < -0.05 ? 'down' : 'ink'}
        />
      </div>

      <div className="rounded-card border border-hairline bg-surface-2 p-5">
        <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
          Why these numbers
        </div>
        <p className="text-sm leading-relaxed text-ink">{insight.reason}</p>
        {insight.takeaway && (
          <p className="mt-3 flex gap-2 text-sm leading-relaxed text-accent">
            <span>→</span>
            <span>{insight.takeaway}</span>
          </p>
        )}
      </div>

      {history?.length > 0 && (
        <div className="rounded-card border border-hairline p-4">
          <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">
            Mentions · last 7 days
          </div>
          <MomentumChart history={history} height={200} rising={rising} />
        </div>
      )}
    </div>
  )
}

function Stories({ drivers }) {
  if (!drivers.length) return <p className="text-sm text-faint">No recent stories for this topic.</p>
  return (
    <ul className="flex flex-col">
      {drivers.map((d) => (
        <li key={d.url} className="border-t border-hairline py-4 first:border-t-0 first:pt-0">
          <a
            href={d.url}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-ink transition-colors hover:text-accent"
          >
            {d.title}
          </a>
          {d.ai_summary && <p className="mt-1.5 text-sm leading-relaxed text-muted">{d.ai_summary}</p>}
          <div className="mt-2 font-mono text-[11px] uppercase tracking-wider text-faint">
            {d.source}
            {d.score > 0 ? ` · ▲ ${d.score}` : ''}
          </div>
        </li>
      ))}
    </ul>
  )
}

const TABS = ['overview', 'stories', 'chat']
const TAB_LABEL = { overview: 'Overview', stories: 'Stories', chat: 'Ask AI' }

export default function TopicModal({ topic, onClose }) {
  const [insight, setInsight] = useState(null)
  const [history, setHistory] = useState(null)
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    setInsight(null)
    setHistory(null)
    setFailed(false)
    setTab('overview')
    api.insight(topic).then(setInsight).catch(() => setFailed(true))
    api.trendHistory(topic, 7).then(setHistory).catch(() => {})
  }, [topic])

  const meta = statusMeta(insight?.status)

  return (
    <Modal
      eyebrow="Topic deep-dive"
      title={displayName(topic)}
      size="xl"
      onClose={onClose}
      badge={insight && <StatusPill rising={meta.rising} label={meta.label} />}
      footer={insight ? 'AI analysis · based on the last 48h of coverage' : null}
    >
      {!insight && !failed && (
        <p className="py-10 text-center text-sm text-faint">
          The AI is reading the coverage and writing the explanation…
        </p>
      )}
      {failed && <p className="py-10 text-center text-sm text-faint">Couldn't load this topic right now.</p>}

      {insight && (
        <>
          <div className="mb-6 flex gap-1 rounded-control border border-hairline bg-surface-2 p-1">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={[
                  'flex-1 rounded-[9px] px-3 py-2 text-sm transition-colors cursor-pointer',
                  tab === t ? 'bg-surface font-medium text-ink shadow' : 'text-muted hover:text-ink',
                ].join(' ')}
              >
                {TAB_LABEL[t]}
                {t === 'stories' ? ` (${insight.drivers.length})` : ''}
              </button>
            ))}
          </div>

          {tab === 'overview' && <Overview insight={insight} history={history} rising={meta.rising} />}
          {tab === 'stories' && <Stories drivers={insight.drivers} />}
          {tab === 'chat' && (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted">
                The AI has already read today's {displayName(topic)} coverage — ask it anything.
              </p>
              <ChatBox
                topic={topic}
                suggestions={[
                  'Should I care about this as a developer?',
                  "Explain the biggest story like I'm new to this",
                  'Is this hype or a real shift?',
                ]}
              />
            </div>
          )}
        </>
      )}
    </Modal>
  )
}
