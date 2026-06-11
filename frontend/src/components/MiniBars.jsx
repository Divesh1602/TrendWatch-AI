export default function MiniBars({ history, tall = false }) {
  if (!history || history.length < 2) return null
  const max = Math.max(...history.map((h) => h.mentions), 1)

  return (
    <div className={`minibars-wrap ${tall ? 'tall' : ''}`}>
      <div className="minibars">
        {history.map((h, i) => {
          const isToday = i === history.length - 1
          const pct = h.mentions > 0 ? Math.max((h.mentions / max) * 100, 14) : 5
          const day = new Date(`${h.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'narrow' })
          return (
            <div
              key={h.date}
              className="minibar-col"
              title={`${h.date}: ${h.mentions} mention${h.mentions === 1 ? '' : 's'}`}
            >
              <span className="minibar-val">{h.mentions > 0 ? h.mentions : ''}</span>
              <div className="minibar-track">
                <span
                  className={`minibar ${isToday ? 'today' : ''} ${h.mentions === 0 ? 'zero' : ''}`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className={`minibar-day ${isToday ? 'today' : ''}`}>{isToday ? '●' : day}</span>
            </div>
          )
        })}
      </div>
      <div className="spark-label">mentions per day · last 7 days · ● today</div>
    </div>
  )
}
