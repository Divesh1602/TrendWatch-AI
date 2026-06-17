import { useEffect, useState } from 'react'
import { Bell, BellRing, Plus, X } from 'lucide-react'
import { api } from '../../api'
import { Card } from './primitives'
import Modal from './Modal'
import Markdown from './Markdown'

function StackReport({ topics, onClose }) {
  const [report, setReport] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api.stackReport(topics).then(setReport).catch(() => setFailed(true))
  }, [topics])

  return (
    <Modal
      eyebrow="Stack health report"
      title={`Your stack: ${topics.join(', ')}`}
      size="xl"
      onClose={onClose}
      footer={report ? 'AI analysis · refreshes every few hours' : null}
    >
      {!report && !failed && <p className="py-10 text-center text-sm text-faint">Grading your stack against today's signals…</p>}
      {failed && <p className="py-10 text-center text-sm text-faint">Couldn't build the report right now.</p>}
      {report && <Markdown>{report.report}</Markdown>}
    </Modal>
  )
}

export default function StackTracker({ tracked, onChange }) {
  const [allTopics, setAllTopics] = useState([])
  const [customTopics, setCustomTopics] = useState([])
  const [input, setInput] = useState('')
  const [showReport, setShowReport] = useState(false)
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')

  const loadTopics = () =>
    api
      .topics()
      .then((d) => {
        setAllTopics(d.topics)
        setCustomTopics(d.custom || [])
      })
      .catch(() => {})

  useEffect(() => {
    loadTopics()
  }, [])

  const add = (topic) => {
    const t = topic.trim().toLowerCase()
    if (t && !tracked.includes(t)) onChange([...tracked, t])
    setInput('')
  }

  const addCustom = async (name) => {
    try {
      await api.addCustomTopic(name)
      await loadTopics()
      add(name)
    } catch (e) {
      alert(e.message)
    }
  }

  const term = input.trim().toLowerCase()
  const suggestions = term ? allTopics.filter((t) => t.startsWith(term) && !tracked.includes(t)).slice(0, 6) : []
  const offerCustom = term.length >= 2 && !allTopics.includes(term)

  return (
    <Card className="p-7">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Your tech stack</div>
          <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">Tracked technologies</h3>
        </div>
        {perm === 'default' && (
          <button
            onClick={async () => setPerm(await Notification.requestPermission())}
            className="flex items-center gap-1.5 rounded-control border border-hairline px-3 py-1.5 text-sm text-muted transition-colors hover:text-ink"
          >
            <Bell className="size-3.5" /> Enable alerts
          </button>
        )}
        {perm === 'granted' && (
          <span className="flex items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1 text-sm text-accent ring-1 ring-accent/25">
            <BellRing className="size-3.5" /> Alerts on
          </span>
        )}
      </div>

      <p className="mt-2 text-sm text-muted">
        Track built-in topics or your own keywords (your product, a competitor…). Alerts surface on
        the dashboard and as desktop notifications.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {tracked.map((t) => (
          <span
            key={t}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
              customTopics.includes(t) ? 'border-accent/40 text-accent' : 'border-hairline text-ink'
            }`}
          >
            {t}
            <button onClick={() => onChange(tracked.filter((x) => x !== t))} title={`Stop tracking ${t}`} className="text-faint hover:text-ink">
              <X className="size-3.5" />
            </button>
          </span>
        ))}

        <div className="relative">
          <input
            value={input}
            placeholder="+ add tech or keyword"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              if (allTopics.includes(term)) add(term)
              else if (offerCustom) addCustom(term)
            }}
            className="rounded-full border border-dashed border-hairline-strong bg-transparent px-3 py-1.5 text-sm text-ink placeholder:text-faint focus:outline-none"
          />
          {(suggestions.length > 0 || offerCustom) && (
            <div className="absolute left-0 top-full z-10 mt-2 flex w-56 flex-col gap-1 rounded-control border border-hairline-strong bg-surface p-1.5 shadow-xl">
              {suggestions.map((s) => (
                <button key={s} onClick={() => add(s)} className="rounded-lg px-3 py-1.5 text-left text-sm text-muted hover:bg-surface-2 hover:text-ink">
                  {s}
                </button>
              ))}
              {offerCustom && (
                <button onClick={() => addCustom(term)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-left text-sm text-accent hover:bg-surface-2">
                  <Plus className="size-3.5" /> track “{term}” as keyword
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {tracked.length > 0 && (
        <button
          onClick={() => setShowReport(true)}
          className="mt-6 rounded-control border border-hairline-strong px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-white/5"
        >
          Analyze my stack
        </button>
      )}

      {showReport && <StackReport topics={tracked} onClose={() => setShowReport(false)} />}
    </Card>
  )
}
