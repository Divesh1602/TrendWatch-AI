import { useEffect, useState } from 'react'
import { Mail } from 'lucide-react'
import { api } from '../../api'
import { Card } from './primitives'

// Email digest subscriptions: add, send-now, unsubscribe.
export default function DeliveryPanel() {
  const [subs, setSubs] = useState([])
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)

  const load = () => api.subscriptions().then(setSubs).catch(() => {})
  useEffect(() => {
    load()
  }, [])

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
      flash("You're in — the digest will land in your inbox daily.")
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
      flash('Digest sent.')
    } catch (err) {
      flash(err.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id) => {
    await api.deleteSubscription(id).catch(() => {})
    load()
  }

  return (
    <Card className="p-7">
      <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Daily delivery</div>
      <h3 className="mt-1 font-serif text-2xl font-bold tracking-tight text-ink">Email digests</h3>
      <p className="mt-2 font-serif text-sm italic text-muted">Get each day's briefing sent to your inbox automatically.</p>

      <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={add}>
        <input
          type="email"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="you@example.com"
          disabled={busy}
          className="w-full rounded-control border border-hairline bg-surface-2 px-3.5 py-2.5 text-sm text-ink placeholder:text-faint focus:border-hairline-strong focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !target.trim()}
          className="bg-grad shrink-0 rounded-control px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
        >
          Subscribe
        </button>
      </form>

      {note && <p className="mt-3 text-sm text-accent">{note}</p>}

      {subs.length > 0 && (
        <ul className="mt-5 flex flex-col divide-y divide-hairline">
          {subs.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="flex items-center gap-2 text-sm text-ink">
                <Mail className="size-4 text-faint" /> {s.target}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-faint">
                {s.last_sent_at
                  ? `last sent ${new Date(s.last_sent_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
                  : 'first delivery within 24h'}
              </span>
              <span className="flex gap-3 text-sm">
                <button disabled={busy} onClick={() => sendNow(s.id)} className="text-muted transition-colors hover:text-ink disabled:opacity-50">
                  Send now
                </button>
                <button onClick={() => remove(s.id)} className="text-muted transition-colors hover:text-caution">
                  Unsubscribe
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
