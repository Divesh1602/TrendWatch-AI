import { displayName } from './TrendGrid.jsx'

export default function QuickStats({ trends, discoveries, onSelect }) {
  if (!trends.length) return null

  const hottest = trends[0]
  const mover = [...trends].sort((a, b) => b.growth - a.growth)[0]
  const gloomiest = [...trends].sort((a, b) => a.sentiment - b.sentiment)[0]
  const launches7d = discoveries.filter(
    (d) => Date.now() - new Date(d.first_seen) < 7 * 86400000,
  ).length

  const tiles = [
    {
      label: 'Biggest buzz',
      value: displayName(hottest.topic),
      detail: `${hottest.mentions} mentions today`,
      topic: hottest.topic,
    },
    {
      label: 'Fastest riser',
      value: displayName(mover.topic),
      detail: `${mover.growth >= 0 ? '+' : ''}${Math.round(mover.growth * 100)}% vs yesterday`,
      topic: mover.topic,
    },
    {
      label: 'Roughest press',
      value: displayName(gloomiest.topic),
      detail: gloomiest.sentiment < -0.05 ? 'negative coverage 😟' : 'nothing too gloomy 🙂',
      topic: gloomiest.topic,
    },
    {
      label: 'Fresh launches',
      value: String(launches7d),
      detail: 'new tech this week',
    },
  ]

  return (
    <div className="quickstats">
      {tiles.map((t) => (
        <button
          key={t.label}
          className={`qstat ${t.topic ? 'clickable' : ''}`}
          onClick={() => t.topic && onSelect(t.topic)}
          title={t.topic ? `Why? Open the ${displayName(t.topic)} breakdown` : undefined}
        >
          <span className="qstat-label">{t.label}</span>
          <span className="qstat-value">{t.value}</span>
          <span className="qstat-detail">{t.detail}</span>
        </button>
      ))}
    </div>
  )
}
