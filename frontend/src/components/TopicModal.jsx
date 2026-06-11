import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../api'
import { displayName } from './TrendGrid.jsx'
import ChatBox from './ChatBox.jsx'
import MentionChart from './MentionChart.jsx'

const STATUS_LABEL = {
  hot: { label: 'On fire', cls: 'hot' },
  rising: { label: 'Rising', cls: 'rising' },
  cooling: { label: 'Cooling off', cls: 'cooling' },
  steady: { label: 'Steady', cls: 'steady' },
  quiet: { label: 'Quiet', cls: 'steady' },
}

function Overview({ insight, history }) {
  return (
    <>
      <div className="stat-row">
        <div className="stat">
          <span className="stat-num">{insight.mentions}</span>
          <span className="stat-label">mentions today</span>
        </div>
        <div className="stat">
          <span className="stat-num">{insight.previous_mentions}</span>
          <span className="stat-label">yesterday</span>
        </div>
        <div className="stat">
          <span className={`stat-num ${insight.growth >= 0 ? 'pos' : 'neg'}`}>
            {insight.growth >= 0 ? '+' : ''}{Math.round(insight.growth * 100)}%
          </span>
          <span className="stat-label">change</span>
        </div>
        <div className="stat">
          <span className={`stat-num ${insight.sentiment > 0.05 ? 'pos' : insight.sentiment < -0.05 ? 'neg' : ''}`}>
            {insight.sentiment > 0.05 ? '🙂' : insight.sentiment < -0.05 ? '😟' : '😐'}
          </span>
          <span className="stat-label">coverage mood</span>
        </div>
      </div>

      <div className="why-box">
        <span className="why-label">Why these numbers?</span>
        <p>{insight.reason}</p>
        {insight.takeaway && <p className="takeaway">→ {insight.takeaway}</p>}
      </div>

      {history && <MentionChart history={history} />}
    </>
  )
}

function Stories({ drivers }) {
  if (!drivers.length) return <p className="muted">No recent stories for this topic.</p>
  return (
    <div className="drivers">
      <ul>
        {drivers.map((d) => (
          <li key={d.url}>
            <a href={d.url} target="_blank" rel="noreferrer">{d.title}</a>
            {d.ai_summary && <p className="driver-summary">{d.ai_summary}</p>}
            <span className="driver-meta">
              {d.source}{d.score > 0 ? ` · ▲ ${d.score}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function TopicModal({ topic, onClose }) {
  const [insight, setInsight] = useState(null)
  const [history, setHistory] = useState(null)
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    setInsight(null)
    setHistory(null)
    setFailed(false)
    setTab('overview')
    api.insight(topic).then(setInsight).catch(() => setFailed(true))
    api.trendHistory(topic, 7).then(setHistory).catch(() => {})
  }, [topic])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const status = STATUS_LABEL[insight?.status] || STATUS_LABEL.steady

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="kicker">Topic deep-dive</span>
            <h2 className="modal-title">{displayName(topic)}</h2>
          </div>
          {insight && <span className={`badge ${status.cls}`}>{status.label}</span>}
          <button className="modal-x" onClick={onClose} title="Close (Esc)">×</button>
        </div>

        {insight && (
          <div className="modal-tabs">
            <button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>
              Overview
            </button>
            <button className={tab === 'stories' ? 'active' : ''} onClick={() => setTab('stories')}>
              Stories ({insight.drivers.length})
            </button>
            <button className={tab === 'chat' ? 'active' : ''} onClick={() => setTab('chat')}>
              💬 Ask AI
            </button>
          </div>
        )}

        <div className="modal-body">
          {!insight && !failed && (
            <p className="muted modal-loading">The AI is reading the coverage and writing the explanation…</p>
          )}
          {failed && <p className="muted">Couldn't load this topic right now.</p>}

          {insight && tab === 'overview' && <Overview insight={insight} history={history} />}
          {insight && tab === 'stories' && <Stories drivers={insight.drivers} />}
          {insight && tab === 'chat' && (
            <div className="chat-tab">
              <p className="muted chat-intro">
                The AI has already read today's {displayName(topic)} coverage — ask it anything.
              </p>
              <ChatBox
                topic={topic}
                suggestions={[
                  'Should I care about this as a developer?',
                  'Explain the biggest story like I\'m new to this',
                  'Is this hype or a real shift?',
                ]}
              />
            </div>
          )}
        </div>

        {insight && <p className="digest-stamp modal-stamp">AI analysis · based on the last 48h of coverage</p>}
      </div>
    </div>,
    document.body,
  )
}
