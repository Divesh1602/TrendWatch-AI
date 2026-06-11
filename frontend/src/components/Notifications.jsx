export default function Notifications({ items, onInspect }) {
  if (!items.length) return null
  return (
    <section className="notifications">
      {items.map((n) => (
        <button
          key={n.topic}
          className={`banner clickable-banner ${n.level}`}
          onClick={() => onInspect(n.topic)}
          title={`See why — full breakdown for ${n.topic}`}
        >
          <span>{n.message}</span>
          <span className="why-hint">see why →</span>
        </button>
      ))}
    </section>
  )
}
