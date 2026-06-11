export default function MentionChart({ history, compact = false }) {
  if (!history || history.length === 0) return null
  const max = Math.max(...history.map((h) => h.mentions), 1)
  const width = 460
  const height = compact ? 80 : 120
  const gap = 8
  const barW = (width - gap * (history.length - 1)) / history.length

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height + 26}`} className="chart">
        {history.map((h, i) => {
          const barH = Math.max((h.mentions / max) * height, h.mentions > 0 ? 4 : 1.5)
          const x = i * (barW + gap)
          const moodCls = h.sentiment > 0.1 ? 'bar-pos' : h.sentiment < -0.1 ? 'bar-neg' : ''
          return (
            <g key={h.date}>
              <rect
                className={`bar ${moodCls}`}
                x={x} y={height - barH} width={barW} height={barH} rx="1.5"
              >
                <title>{`${h.date}: ${h.mentions} mentions, mood ${h.sentiment >= 0 ? '+' : ''}${h.sentiment}`}</title>
              </rect>
              {h.mentions > 0 && (
                <text className="bar-value" x={x + barW / 2} y={height - barH - 5} textAnchor="middle">
                  {h.mentions}
                </text>
              )}
              <text className="bar-day" x={x + barW / 2} y={height + 16} textAnchor="middle">
                {h.date.slice(5).replace('-', '/')}
              </text>
            </g>
          )
        })}
      </svg>
      {!compact && (
        <div className="chart-legend">
          mentions per day · <span className="lg-pos">green</span> = positive coverage,{' '}
          <span className="lg-neg">red</span> = negative
        </div>
      )}
    </div>
  )
}
