import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Bell, Rocket, Sparkles } from 'lucide-react'
import { api } from '../../api'
import { displayName, relativeTime, sentimentLabel, sourceMeta, statusMeta } from '../lib/format'
import { Card, SectionHeader, SourceBadge } from '../components/primitives'
import MomentumTape from '../components/MomentumTape'
import TopicImage from '../components/TopicImage'
import TrendCard from '../components/TrendCard'

// Four headline reads, derived from the trend set — qualitative, not numeric.
// Each tile carries the topic's art and opens its deep-dive.
function QuickStats({ trends, discoveries, onOpen }) {
  if (!trends.length) return null
  const hottest = trends[0]
  const riser = [...trends].sort((a, b) => b.growth - a.growth)[0]
  const gloomiest = [...trends].sort((a, b) => a.sentiment - b.sentiment)[0]
  const latestLaunch = discoveries[0]

  const tiles = [
    { label: 'Biggest buzz', value: displayName(hottest.topic), detail: 'most discussed today', topic: hottest.topic },
    { label: 'Fastest riser', value: displayName(riser.topic), detail: 'gaining attention fastest', topic: riser.topic },
    { label: 'Roughest press', value: displayName(gloomiest.topic), detail: sentimentLabel(gloomiest.sentiment).toLowerCase() + ' coverage', topic: gloomiest.topic },
    {
      label: 'Fresh launch',
      value: latestLaunch ? latestLaunch.name : 'Nothing new yet',
      detail: latestLaunch ? 'just launched' : 'check back soon',
      topic: latestLaunch ? null : null,
      art: latestLaunch ? 'agents' : 'default',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map((t) => (
        <button
          key={t.label}
          onClick={() => t.topic && onOpen(t.topic)}
          disabled={!t.topic}
          className="group flex items-center gap-4 overflow-hidden rounded-card border border-hairline bg-surface p-3 text-left transition-colors enabled:hover:border-hairline-strong enabled:hover:bg-surface-2"
        >
          <div className="size-14 shrink-0">
            <TopicImage topic={t.topic || t.art} className="size-14 rounded-xl" overlay={false} />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">{t.label}</div>
            <div className="mt-0.5 truncate font-display text-base font-semibold tracking-tight text-ink">{t.value}</div>
            <div className="truncate text-xs text-muted">{t.detail}</div>
          </div>
        </button>
      ))}
    </div>
  )
}

function Notifications({ items, onOpen }) {
  if (!items.length) return null
  return (
    <div className="flex flex-col gap-2">
      {items.map((n) => (
        <button
          key={n.topic}
          onClick={() => onOpen(n.topic)}
          className={[
            'group flex items-center justify-between gap-4 rounded-control border px-4 py-3 text-left text-sm transition-colors',
            n.level === 'info'
              ? 'border-hairline bg-surface text-muted hover:border-hairline-strong'
              : 'border-accent/25 bg-accent/10 text-ink hover:border-accent/40',
          ].join(' ')}
        >
          <span className="flex items-center gap-2.5">
            <Bell className={`size-4 ${n.level === 'info' ? 'text-faint' : 'text-accent'}`} />
            {n.message}
          </span>
          <span className="shrink-0 text-faint transition-colors group-hover:text-muted">see why →</span>
        </button>
      ))}
    </div>
  )
}

function Hero({ leader, onExplore, onAnalytics, trends, onOpen }) {
  const meta = leader ? statusMeta(leader.status) : null
  return (
    <section className="hero-atmosphere v2-rise overflow-hidden rounded-card border border-hairline">
      <div className="grid grid-cols-1 gap-10 p-8 sm:p-12 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="min-w-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-hairline bg-white/5 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            <Sparkles className="size-3 text-accent" /> Technology intelligence
          </div>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">
            Technology trends.
            <br />
            <span className="text-grad">Measured, not guessed.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted">
            Monitor emerging technologies across developer communities, repositories, research, and
            industry discussion — in one calm instrument.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              onClick={onExplore}
              className="bg-grad inline-flex items-center gap-2 rounded-control px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_30px_rgba(139,92,246,0.35)] transition-transform hover:-translate-y-0.5"
            >
              Explore trends <ArrowRight className="size-4" />
            </button>
            <button
              onClick={onAnalytics}
              className="inline-flex items-center gap-2 rounded-control border border-hairline-strong px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/5"
            >
              View analytics
            </button>
          </div>
        </div>

        {/* The instrument: the single most important mover, right now. */}
        {leader && (
          <button
            onClick={() => onOpen(leader.topic)}
            className="group relative min-w-0 overflow-hidden rounded-card border border-hairline text-left transition-colors hover:border-hairline-strong"
          >
            <TopicImage topic={leader.topic} className="h-72 w-full" />
            {/* Top-mover readout, overlaid on the feed image. */}
            <div className="absolute inset-x-0 top-0 flex items-start justify-between p-6">
              <span className="rounded-full bg-black/40 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-white/80 backdrop-blur">
                Top mover
              </span>
              <span
                className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] backdrop-blur ${
                  meta.rising ? 'bg-grad text-white' : 'bg-black/40 text-white/80'
                }`}
              >
                {meta.label}
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
              <div>
                <div className="font-display text-4xl font-semibold tracking-tight text-white">
                  {displayName(leader.topic)}
                </div>
                <div className="mt-1 text-sm text-white/70">leading the field right now</div>
              </div>
              <span className="flex items-center gap-1 text-sm text-white/70 transition-colors group-hover:text-white">
                Full analysis <ArrowUpRight className="size-3.5" />
              </span>
            </div>
          </button>
        )}
      </div>
      <MomentumTape trends={trends} onSelect={onOpen} />
    </section>
  )
}

function LatestSignals({ articles, onTopic }) {
  const items = articles.slice(0, 6)
  return (
    <Card className="p-7">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-ink">Latest signals</h3>
        <span className="font-mono text-[11px] uppercase tracking-wider text-faint">live feed</span>
      </div>
      <ul className="flex flex-col">
        {items.map((a) => {
          const src = sourceMeta(a.source)
          return (
            <li key={a.id} className="border-t border-hairline first:border-t-0">
              <a
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="group flex items-start gap-4 py-3.5"
              >
                <SourceBadge tag={src.tag} label={src.label} />
                <span className="min-w-0 flex-1 truncate text-sm text-muted transition-colors group-hover:text-ink">
                  {a.title}
                </span>
                <span className="tnum shrink-0 text-xs text-faint">{relativeTime(a.published_at)}</span>
              </a>
            </li>
          )
        })}
        {!items.length && <li className="py-6 text-sm text-faint">No signals yet — refresh to pull the latest.</li>}
      </ul>
    </Card>
  )
}

function AiInsight({ leader }) {
  const [insight, setInsight] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!leader) return
    setInsight(null)
    setFailed(false)
    api.insight(leader.topic).then(setInsight).catch(() => setFailed(true))
  }, [leader?.topic])

  return (
    <Card className="relative overflow-hidden p-7">
      <div className="bg-grad pointer-events-none absolute -right-16 -top-16 size-40 rounded-full opacity-20 blur-3xl" />
      <div className="mb-4 flex items-center gap-2">
        <Sparkles className="size-4 text-accent" />
        <h3 className="font-display text-lg font-semibold text-ink">AI insight</h3>
      </div>
      {!leader || failed ? (
        <p className="text-sm text-faint">Insights appear once there's enough signal to summarize.</p>
      ) : !insight ? (
        <p className="text-sm text-faint">Reading the room…</p>
      ) : (
        <>
          <p className="text-base leading-relaxed text-ink">{insight.takeaway}</p>
          {insight.reason && <p className="mt-3 text-sm leading-relaxed text-muted">{insight.reason}</p>}
          <div className="mt-5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-faint">
            <span>{displayName(insight.topic)}</span>
            <span>·</span>
            <span>{sentimentLabel(insight.sentiment)}</span>
            {insight.generated_by && (
              <>
                <span>·</span>
                <span>{insight.generated_by}</span>
              </>
            )}
          </div>
        </>
      )}
    </Card>
  )
}

export default function Dashboard() {
  const { trends, articles, discoveries, notifications, loading, openTopic } = useOutletContext()
  const navigate = useNavigate()

  const leader = trends[0]
  const movers = trends.slice(1, 4)
  const freshLaunches = discoveries.slice(0, 3)

  if (loading && !trends.length) {
    return <div className="py-32 text-center text-sm text-faint">Calibrating the instrument…</div>
  }

  return (
    <div className="flex flex-col gap-24">
      <Hero
        leader={leader}
        trends={trends}
        onExplore={() => navigate('/trends')}
        onAnalytics={() => navigate('/analytics')}
        onOpen={openTopic}
      />

      {notifications.length > 0 && (
        <section className="v2-rise v2-rise-1 -mt-12">
          <Notifications items={notifications} onOpen={openTopic} />
        </section>
      )}

      <section className="v2-rise v2-rise-1">
        <QuickStats trends={trends} discoveries={discoveries} onOpen={openTopic} />
      </section>

      <section className="v2-rise v2-rise-2">
        <SectionHeader
          eyebrow="Leading the field"
          title="Top trending technologies"
          action={
            <button
              onClick={() => navigate('/trends')}
              className="flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink"
            >
              All trends <ArrowRight className="size-4" />
            </button>
          }
        />
        <div className="grid gap-6 md:grid-cols-3">
          {movers.map((t) => (
            <TrendCard key={t.topic} trend={t} onOpen={openTopic} />
          ))}
          {!movers.length && (
            <p className="text-sm text-faint">Not enough movement yet — refresh to measure.</p>
          )}
        </div>
      </section>

      <section className="v2-rise grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <LatestSignals articles={articles} onTopic={openTopic} />
        <AiInsight leader={leader} />
      </section>

      {freshLaunches.length > 0 && (
        <section className="v2-rise">
          <SectionHeader
            eyebrow="Fresh off the press"
            title="New launches"
            action={
              <button
                onClick={() => navigate('/launches')}
                className="flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink"
              >
                All launches <ArrowRight className="size-4" />
              </button>
            }
          />
          <div className="grid gap-6 md:grid-cols-3">
            {freshLaunches.map((d) => (
              <a
                key={d.id}
                href={d.url}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col gap-2 rounded-card border border-hairline bg-surface p-6 transition-colors hover:border-hairline-strong hover:bg-surface-2"
              >
                <Rocket className="size-4 text-accent" />
                <h4 className="font-display text-lg font-semibold tracking-tight text-ink">{d.name}</h4>
                {d.description && <p className="text-sm italic text-muted">“{d.description}”</p>}
                <span className="mt-auto pt-2 font-mono text-[11px] uppercase tracking-wider text-faint">
                  {d.source} · {relativeTime(d.first_seen)}
                </span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
