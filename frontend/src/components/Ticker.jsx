export default function Ticker({ articles }) {
  if (!articles.length) return null
  const items = articles.slice(0, 14)
  const loop = [...items, ...items] // duplicated for a seamless marquee loop

  return (
    <div className="ticker" title="Latest headlines — hover to pause">
      <span className="ticker-label">⚡ Live</span>
      <div className="ticker-viewport">
        <div className="ticker-track">
          {loop.map((a, i) => (
            <a key={`${a.id}-${i}`} href={a.url} target="_blank" rel="noreferrer">
              <b>{a.source}</b> {a.title}
              <span className="tick-sep">●</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
