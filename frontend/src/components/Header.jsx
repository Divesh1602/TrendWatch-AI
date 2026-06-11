const DATE_FMT = new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
})

export default function Header({ health, onRefresh, refreshing }) {
  return (
    <header className="masthead">
      <div className="brand">
        <h1>TrendWatch <em>AI</em></h1>
        <span className="tagline">mission control for tech trends</span>
      </div>
      <div className="masthead-right">
        <span className="dateline">{DATE_FMT.format(new Date())}</span>
        {health && (
          <>
            <span className="pill">{health.articles} articles</span>
            <span className={`pill ${health.ai_enabled ? 'pill-ok' : 'pill-warn'}`}>
              {health.ai_enabled ? '✦ AI insights on' : 'AI insights off'}
            </span>
          </>
        )}
        <button className="btn" onClick={onRefresh} disabled={refreshing}>
          {refreshing ? 'Fetching…' : '↻ Refresh'}
        </button>
      </div>
    </header>
  )
}
