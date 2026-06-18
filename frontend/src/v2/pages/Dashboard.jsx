import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { api } from '../../api'
import { displayName, relativeTime, sentimentLabel, sourceMeta, statusMeta } from '../lib/format'
import { SectionBar } from '../components/primitives'
import TopicImage from '../components/TopicImage'

// ── The front page ───────────────────────────────────────────────
// TrendWatch presented as a daily broadsheet: a didone masthead, a folio
// line, a lead story (the top mover, with an AI-written standfirst), a wire
// sidebar of latest signals, an index of the day's reads, secondary
// headlines across the field, and a launches strip "off the press".

const today = () =>
  new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

function Masthead({ signals }) {
  return (
    <header className="v2-rise text-center">
      <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.34em] text-faint">
        {today()}
      </div>
      <h1 className="font-masthead text-6xl font-black leading-none tracking-[-0.02em] text-ink sm:text-8xl">
        TrendWatch
      </h1>
      <p className="mt-3 font-serif text-base italic text-muted">
        “Technology trends, measured — not guessed.”
      </p>
      <div className="mt-5 flex items-center justify-between border-y-[3px] border-ink py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-ink">
        <span>Late Edition</span>
        <span className="hidden sm:block">Daily Technology Intelligence</span>
        <span className="tnum">{signals} signals tracked</span>
      </div>
    </header>
  )
}

// Breaking-news ribbon, shown only when a tracked topic has a real alert.
function Bulletin({ items, onOpen }) {
  const alerts = items.filter((n) => n.level !== 'info').slice(0, 3)
  if (!alerts.length) return null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-hairline pb-3 font-serif text-sm">
      <span className="bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-canvas">
        Bulletin
      </span>
      {alerts.map((n, i) => (
        <button
          key={n.topic}
          onClick={() => onOpen(n.topic)}
          className="text-ink transition-colors hover:text-accent"
        >
          {n.message}
          {i < alerts.length - 1 && <span className="ml-3 text-faint">·</span>}
        </button>
      ))}
    </div>
  )
}

function LeadStory({ leader, onOpen }) {
  const [insight, setInsight] = useState(null)
  const [failed, setFailed] = useState(false)
  const meta = statusMeta(leader.status)

  useEffect(() => {
    setInsight(null)
    setFailed(false)
    api.insight(leader.topic).then(setInsight).catch(() => setFailed(true))
  }, [leader.topic])

  const name = displayName(leader.topic)
  const headline = meta.rising
    ? `${name} surges to the top of the field`
    : `${name} holds the lead as the field cools`
  const lede =
    insight?.takeaway ||
    `${name} is leading TrendWatch's index today, drawing ${sentimentLabel(
      leader.sentiment,
    ).toLowerCase()} coverage across developer communities, repositories, research, and industry press.`

  return (
    <article className="min-w-0">
      <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
        Top mover · {meta.label}
      </div>
      <h2 className="font-serif text-4xl font-bold leading-[1.04] tracking-tight text-ink sm:text-5xl">
        {headline}
      </h2>
      <div className="mt-3 border-y border-hairline py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-faint">
        By TrendWatch&nbsp;AI
        <span className="mx-2">·</span>
        {sentimentLabel(leader.sentiment)} coverage
        {insight?.generated_by && (
          <>
            <span className="mx-2">·</span>
            {insight.generated_by}
          </>
        )}
      </div>

      <button
        onClick={() => onOpen(leader.topic)}
        className="group mt-5 block w-full overflow-hidden rounded-sm text-left"
      >
        <TopicImage topic={leader.topic} className="h-72 w-full sm:h-80" />
      </button>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
        Pictured — {name}, the day's leading technology
      </p>

      <p className="dropcap news-body mt-5 text-[15px] text-ink">
        {lede}
      </p>
      {insight?.reason && !failed && (
        <p className="news-body mt-3 text-[15px] text-muted">{insight.reason}</p>
      )}

      <button
        onClick={() => onOpen(leader.topic)}
        className="mt-4 inline-flex items-center gap-1 font-serif text-sm font-semibold italic text-accent transition-colors hover:text-ink"
      >
        Continue — full analysis <ArrowUpRight className="size-3.5" />
      </button>
    </article>
  )
}

// The right rail: latest signals set as a newspaper wire column.
function Wire({ articles }) {
  const items = articles.slice(0, 8)
  return (
    <aside className="min-w-0">
      <SectionBar>The Wire — Latest Signals</SectionBar>
      <ul className="flex flex-col">
        {items.map((a) => {
          const src = sourceMeta(a.source)
          return (
            <li key={a.id} className="border-t border-hairline first:border-t-0">
              <a
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="group block py-3"
              >
                <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                  <span>{src.label}</span>
                  <span className="tnum">{relativeTime(a.published_at)}</span>
                </div>
                <div className="font-serif text-[15px] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                  {a.title}
                </div>
              </a>
            </li>
          )
        })}
        {!items.length && (
          <li className="py-6 font-serif text-sm italic text-faint">
            No signals yet — refresh to pull the latest off the wire.
          </li>
        )}
      </ul>
    </aside>
  )
}

// A boxed "Inside Today" index of the qualitative reads.
function IndexBox({ trends, discoveries, onOpen }) {
  if (!trends.length) return null
  const riser = [...trends].sort((a, b) => b.growth - a.growth)[0]
  const gloomiest = [...trends].sort((a, b) => a.sentiment - b.sentiment)[0]
  const launch = discoveries[0]

  const rows = [
    { label: 'Biggest buzz', value: displayName(trends[0].topic), topic: trends[0].topic },
    { label: 'Fastest riser', value: displayName(riser.topic), topic: riser.topic },
    { label: 'Roughest press', value: displayName(gloomiest.topic), topic: gloomiest.topic },
    { label: 'Off the press', value: launch ? launch.name : 'Nothing new yet', href: launch?.url },
  ]

  const rowClass =
    'group flex w-full items-baseline justify-between gap-3 py-2 text-left'
  const labelEl = (r) => (
    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">{r.label}</span>
  )
  const valueEl = (r, active) => (
    <span
      className={`truncate font-serif text-sm font-semibold text-ink ${
        active ? 'transition-colors group-hover:text-accent' : ''
      }`}
    >
      {r.value}
    </span>
  )

  return (
    <div className="border-2 border-ink p-4">
      <div className="mb-3 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-ink">
        Inside Today's Edition
      </div>
      <ul className="flex flex-col">
        {rows.map((r) => (
          <li key={r.label} className="border-t border-hairline first:border-t-0">
            {r.href ? (
              <a href={r.href} target="_blank" rel="noreferrer" className={rowClass}>
                {labelEl(r)}
                {valueEl(r, true)}
              </a>
            ) : r.topic ? (
              <button onClick={() => onOpen(r.topic)} className={rowClass}>
                {labelEl(r)}
                {valueEl(r, true)}
              </button>
            ) : (
              <div className={rowClass}>
                {labelEl(r)}
                {valueEl(r, false)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

// Secondary headlines across the field — columned, rule-separated.
function AcrossTheField({ movers, onOpen }) {
  if (!movers.length) return null
  return (
    <section className="v2-rise">
      <SectionBar>Across the Field</SectionBar>
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-3 md:divide-x md:divide-hairline">
        {movers.map((t, i) => {
          const meta = statusMeta(t.status)
          return (
            <button
              key={t.topic}
              onClick={() => onOpen(t.topic)}
              className={`group text-left ${i > 0 ? 'md:pl-8' : ''}`}
            >
              <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                {meta.label}
              </div>
              <h3 className="font-serif text-2xl font-bold leading-tight tracking-tight text-ink transition-colors group-hover:text-accent">
                {displayName(t.topic)}
              </h3>
              <p className="news-body mt-2 text-sm text-muted">
                {sentimentLabel(t.sentiment)} coverage{' '}
                {meta.rising ? 'as momentum builds' : 'while interest steadies'} across the
                communities TrendWatch monitors.
              </p>
              <span className="mt-2 inline-flex items-center gap-1 font-serif text-sm italic text-faint transition-colors group-hover:text-ink">
                Read more <ArrowUpRight className="size-3" />
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function OffThePress({ launches }) {
  if (!launches.length) return null
  return (
    <section className="v2-rise">
      <SectionBar>Fresh Off the Press — New Launches</SectionBar>
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-3 md:divide-x md:divide-hairline">
        {launches.map((d, i) => (
          <a
            key={d.id}
            href={d.url}
            target="_blank"
            rel="noreferrer"
            className={`group ${i > 0 ? 'md:pl-8' : ''}`}
          >
            <h4 className="font-serif text-xl font-bold leading-tight tracking-tight text-ink transition-colors group-hover:text-accent">
              {d.name}
            </h4>
            {d.description && (
              <p className="news-body mt-2 text-sm italic text-muted">“{d.description}”</p>
            )}
            <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              {d.source} · {relativeTime(d.first_seen)}
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}

export default function Dashboard() {
  const { trends, articles, discoveries, notifications, health, openTopic } = useOutletContext()
  const navigate = useNavigate()

  const leader = trends[0]
  const movers = trends.slice(1, 4)
  const freshLaunches = discoveries.slice(0, 3)

  if (!trends.length) {
    return <div className="py-32 text-center font-serif text-base italic text-faint">Setting today's edition…</div>
  }

  return (
    <div className="flex flex-col gap-12">
      <Masthead signals={health?.articles ?? articles.length} />

      {notifications.length > 0 && <Bulletin items={notifications} onOpen={openTopic} />}

      {/* Front page: lead story + wire rail/index */}
      <section className="grid gap-8 lg:grid-cols-[1.7fr_1fr] lg:gap-12 lg:divide-x lg:divide-hairline">
        <div className="v2-rise">
          <LeadStory leader={leader} onOpen={openTopic} />
        </div>
        <div className="v2-rise v2-rise-1 flex flex-col gap-8 lg:pl-12">
          <IndexBox trends={trends} discoveries={discoveries} onOpen={openTopic} />
          <Wire articles={articles} />
        </div>
      </section>

      <AcrossTheField movers={movers} onOpen={openTopic} />

      <OffThePress launches={freshLaunches} />

      <footer className="border-t-2 border-ink pt-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
        TrendWatch · Measured, not guessed ·{' '}
        <button onClick={() => navigate('/trends')} className="underline-offset-2 hover:text-ink hover:underline">
          Browse all trends
        </button>
      </footer>
    </div>
  )
}
