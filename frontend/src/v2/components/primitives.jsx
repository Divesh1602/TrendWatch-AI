// Small, composable building blocks. Everything data-shaped uses tabular mono
// (the .tnum class); prose stays in Inter.

export function Card({ as: Tag = 'div', className = '', interactive = false, ...props }) {
  return (
    <Tag
      className={[
        'rounded-card border border-hairline bg-surface',
        interactive &&
          'cursor-pointer transition-colors duration-200 hover:border-hairline-strong hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  )
}

// ── Newspaper furniture ──────────────────────────────────────────
const todayLine = () =>
  new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

// A section front: a folio line, a didone section title, and a bold rule —
// the same broadsheet language as the front page, scaled for inner tabs.
export function PageMasthead({ kicker, title, dek }) {
  return (
    <header className="v2-rise">
      <div className="flex items-center justify-between border-b border-hairline pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
        <span>{kicker}</span>
        <span className="hidden sm:block">{todayLine()}</span>
      </div>
      <h1 className="mt-4 font-masthead text-5xl font-black tracking-[-0.02em] text-ink sm:text-6xl">
        {title}
      </h1>
      {dek && <p className="mt-2 font-serif text-base italic text-muted">{dek}</p>}
      <div className="mt-4 border-t-2 border-ink" />
    </header>
  )
}

// A newspaper section bar: a bold top rule with a small-caps label.
export function SectionBar({ children, className = '' }) {
  return (
    <div className={`mb-5 border-t-2 border-ink pt-2 ${className}`}>
      <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-ink">
        {children}
      </h2>
    </div>
  )
}

// Eyebrow + title + optional action, with generous spacing above each section.
export function SectionHeader({ eyebrow, title, action, className = '' }) {
  return (
    <div className={`mb-7 flex items-end justify-between gap-6 ${className}`}>
      <div>
        {eyebrow && (
          <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-faint">
            {eyebrow}
          </div>
        )}
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{title}</h2>
      </div>
      {action}
    </div>
  )
}

// A metric. value renders in tabular mono; label is quiet prose.
export function StatNumber({ value, label, accent = false, className = '' }) {
  return (
    <div className={className}>
      <div
        className={`tnum text-3xl font-semibold leading-none ${accent ? 'text-grad' : 'text-ink'}`}
      >
        {value}
      </div>
      {label && <div className="mt-2 text-sm text-muted">{label}</div>}
    </div>
  )
}

export function StatusPill({ status, rising, label }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider',
        rising
          ? 'bg-accent/12 text-accent ring-1 ring-accent/25'
          : 'bg-down/12 text-muted ring-1 ring-hairline',
      ].join(' ')}
    >
      <span className={`size-1.5 rounded-full ${rising ? 'bg-grad' : 'bg-down'}`} />
      {label}
    </span>
  )
}

export function SourceBadge({ tag, label }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border border-hairline px-2 py-0.5 text-xs text-muted"
      title={label}
    >
      <span className="tnum text-[10px] font-medium tracking-wider text-faint">{tag}</span>
    </span>
  )
}

// A small directional delta, e.g. "+34%". Up reads accent, down reads slate.
export function Delta({ value, rising }) {
  return (
    <span className={`tnum text-sm font-medium ${rising ? 'text-accent' : 'text-muted'}`}>
      {value}
    </span>
  )
}
