import { useEffect, useState } from 'react'
import { api } from '../api'

export default function DeliveryPanel() {
  const [subs, setSubs] = useState([])
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)

  const load = () => api.subscriptions().then(setSubs).catch(() => { })
  useEffect(() => { load() }, [])

  const flash = (msg) => {
    setNote(msg)
    setTimeout(() => setNote(null), 5000)
  }

  const add = async (e) => {
    e.preventDefault()
    if (!target.trim() || busy) return
    setBusy(true)
    try {
      await api.addSubscription(target.trim())
      setTarget('')
      await load()
      flash("✓ You're in — the digest will land in your inbox daily.")
    } catch (err) {
      flash(err.message)
    } finally {
      setBusy(false)
    }
  }

  const sendNow = async (id) => {
    setBusy(true)
    try {
      await api.sendSubscriptionNow(id)
      await load()
      flash('✓ Digest sent!')
    } catch (err) {
      flash(err.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id) => {
    await api.deleteSubscription(id).catch(() => { })
    load()
  }

  return (
    <section className="panel delivery">
      <div className="panel-head">
        <h2>📬 Daily delivery</h2>
      </div>
      <p className="panel-explain">
        Get each day's digest sent to your inbox automatically — just add your email below.
      </p>
      <form className="delivery-form" onSubmit={add}>
        <input
          type="email"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="you@example.com"
          disabled={busy}
        />
        <button type="submit" className="btn" disabled={busy || !target.trim()}>Subscribe</button>
      </form>
      {note && <p className="delivery-note">{note}</p>}
      {subs.length > 0 && (
        <ul className="delivery-list">
          {subs.map((s) => (
            <li key={s.id}>
              <span className="delivery-target">✉️ {s.target}</span>
              <span className="delivery-meta">
                {s.last_sent_at
                  ? `last delivered ${new Date(s.last_sent_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
                  : 'first delivery within 24 hours'}
              </span>
              <span className="delivery-actions">
                <button className="chat-trigger" disabled={busy} onClick={() => sendNow(s.id)}>send now</button>
                <button className="chat-trigger" onClick={() => remove(s.id)}>unsubscribe</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
