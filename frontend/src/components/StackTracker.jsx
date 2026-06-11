import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../api'
import { renderMarkdown } from '../markdown.js'

function StackReportModal({ topics, onClose }) {
  const [report, setReport] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api.stackReport(topics).then(setReport).catch(() => setFailed(true))
  }, [topics])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="kicker">Stack health report</span>
            <h2 className="modal-title">Your stack: {topics.join(', ')}</h2>
          </div>
          <button className="modal-x" onClick={onClose} title="Close (Esc)">×</button>
        </div>
        <div className="modal-body">
          {!report && !failed && (
            <p className="muted modal-loading">Grading your stack against today's signals…</p>
          )}
          {failed && <p className="muted">Couldn't build the report right now.</p>}
          {report && (
            <div className="digest-body" dangerouslySetInnerHTML={renderMarkdown(report.report)} />
          )}
        </div>
        {report && (
          <p className="digest-stamp modal-stamp">
            AI analysis · refreshes every few hours
          </p>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default function StackTracker({ tracked, onChange }) {
  const [allTopics, setAllTopics] = useState([])
  const [customTopics, setCustomTopics] = useState([])
  const [input, setInput] = useState('')
  const [showReport, setShowReport] = useState(false)
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  )

  const loadTopics = () =>
    api.topics().then((d) => {
      setAllTopics(d.topics)
      setCustomTopics(d.custom || [])
    }).catch(() => {})

  useEffect(() => { loadTopics() }, [])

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

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') return
    setNotifPermission(await Notification.requestPermission())
  }

  const term = input.trim().toLowerCase()
  const suggestions = term
    ? allTopics.filter((t) => t.startsWith(term) && !tracked.includes(t)).slice(0, 6)
    : []
  const offerCustom = term.length >= 2 && !allTopics.includes(term)

  return (
    <section className="tracker">
      <div className="tracker-head">
        <div className="tracker-title">Your tech stack</div>
        {notifPermission === 'default' && (
          <button className="chat-trigger" onClick={requestNotifications} title="Get a desktop notification when your stack heats up or cools down">
            🔔 enable alerts
          </button>
        )}
        {notifPermission === 'granted' && <span className="pill pill-ok">🔔 alerts on</span>}
      </div>
      <p>
        Track anything — built-in topics or your own keywords (your product, a competitor…).
        Alerts appear below and as desktop notifications.
      </p>
      <div className="chips">
        {tracked.map((t) => (
          <span key={t} className={`chip ${customTopics.includes(t) ? 'chip-custom' : ''}`}>
            {t}
            <button className="chip-x" title={`Stop tracking ${t}`} onClick={() => onChange(tracked.filter((x) => x !== t))}>×</button>
          </span>
        ))}
        <div className="chip-input-wrap">
          <input
            className="chip-input"
            value={input}
            placeholder="+ add tech or keyword"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              if (allTopics.includes(term)) add(term)
              else if (offerCustom) addCustom(term)
            }}
          />
          {(suggestions.length > 0 || offerCustom) && (
            <div className="suggestions">
              {suggestions.map((s) => (
                <button key={s} onClick={() => add(s)}>{s}</button>
              ))}
              {offerCustom && (
                <button className="suggestion-custom" onClick={() => addCustom(term)}>
                  ✚ track “{term}” as custom keyword
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {tracked.length > 0 && (
        <button className="btn report-btn" onClick={() => setShowReport(true)}>
          📋 Analyze my stack
        </button>
      )}
      {showReport && <StackReportModal topics={tracked} onClose={() => setShowReport(false)} />}
    </section>
  )
}
