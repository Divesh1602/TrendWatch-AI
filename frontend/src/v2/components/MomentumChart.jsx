// The large, calm momentum chart — one big readable chart instead of many small
// ones. Built on recharts. `history` is [{ date, mentions, sentiment }].

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

function shortDate(d) {
  return d?.slice(5).replace('-', '/') ?? ''
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-control border border-hairline-strong bg-surface/95 px-3 py-2 shadow-xl backdrop-blur">
      <div className="font-mono text-[11px] uppercase tracking-wider text-faint">{label}</div>
      <div className="tnum mt-1 text-lg font-semibold text-ink">{p.mentions} mentions</div>
      <div className="text-xs text-muted">
        sentiment <span className="tnum">{p.sentiment >= 0 ? '+' : ''}{p.sentiment}</span>
      </div>
    </div>
  )
}

export default function MomentumChart({ history = [], height = 280, rising = true }) {
  if (!history.length) {
    return (
      <div className="flex items-center justify-center text-sm text-faint" style={{ height }}>
        No history yet — refresh to start measuring.
      </div>
    )
  }
  const stroke = rising ? '#0891b2' : '#94a3b8'

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={history} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <defs>
          <linearGradient id="momentumFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={rising ? '#06b6d4' : '#94a3b8'} stopOpacity="0.30" />
            <stop offset="100%" stopColor={rising ? '#06b6d4' : '#94a3b8'} stopOpacity="0" />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={shortDate}
          tick={{ fill: '#5b6678', fontSize: 11, fontFamily: 'Geist Mono, monospace' }}
          axisLine={false}
          tickLine={false}
          dy={8}
        />
        <YAxis
          tick={{ fill: '#5b6678', fontSize: 11, fontFamily: 'Geist Mono, monospace' }}
          axisLine={false}
          tickLine={false}
          width={44}
          allowDecimals={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(148,163,184,0.2)' }} />
        <Area
          type="monotone"
          dataKey="mentions"
          stroke={stroke}
          strokeWidth={2}
          fill="url(#momentumFill)"
          dot={false}
          isAnimationActive={false}
          activeDot={{ r: 4, fill: stroke, stroke: '#0b1020', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
