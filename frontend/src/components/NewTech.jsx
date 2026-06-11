import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import ChatBox from './ChatBox.jsx'

const CATEGORY_META = {
  'ai-model': { icon: '🤖', label: 'AI model' },
  'dev-tool': { icon: '🛠️', label: 'Dev tool' },
  framework: { icon: '🧩', label: 'Framework' },
  library: { icon: '📦', label: 'Library' },
  app: { icon: '📱', label: 'App' },
  hardware: { icon: '🔌', label: 'Hardware' },
  platform: { icon: '☁️', label: 'Platform' },
  other: { icon: '✨', label: 'New' },
}

function timeAgo(iso) {
  const days = Math.floor((Date.now() - new Date(iso)) / 86400000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days} days ago`
}

function DiscoveryChatModal({ discovery, onClose }) {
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
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="kicker">New launch — chat</span>
            <h2 className="modal-title">{discovery.name}</h2>
          </div>
          <button className="modal-x" onClick={onClose} title="Close (Esc)">×</button>
        </div>
        <div className="modal-body">
          {discovery.description && <p className="muted chat-intro">{discovery.description}</p>}
          <ChatBox
            discoveryId={discovery.id}
            suggestions={[
              'What problem does this solve?',
              'How is this different from what already exists?',
              'Who should try this?',
            ]}
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function NewTech({ discoveries }) {
  const [category, setCategory] = useState('all')
  const [chatFor, setChatFor] = useState(null)
  const present = [...new Set(discoveries.map((d) => d.category))]
  const filtered = category === 'all' ? discoveries : discoveries.filter((d) => d.category === category)

  return (
    <section className="section">
      <div className="section-head">
        <span className="kicker">№ 02 — Fresh Off The Press</span>
        <h2>New technology, just launched</h2>
      </div>
      <p className="section-explain">
        Brand-new tools, apps and AI models our scanner spotted being introduced to the
        market in the last two weeks. Click a card to read the announcement, or hit 💬
        to ask the AI about it.
      </p>
      {present.length > 1 && (
        <div className="filter-chips">
          <button className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>
            All ({discoveries.length})
          </button>
          {present.map((c) => {
            const meta = CATEGORY_META[c] || CATEGORY_META.other
            const count = discoveries.filter((d) => d.category === c).length
            return (
              <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>
                {meta.icon} {meta.label} ({count})
              </button>
            )
          })}
        </div>
      )}
      {discoveries.length === 0 ? (
        <div className="empty-note">
          No new launches detected yet — refresh the news and we'll scan the latest headlines.
        </div>
      ) : (
        <div className="newtech-grid">
          {filtered.map((d) => {
            const meta = CATEGORY_META[d.category] || CATEGORY_META.other
            return (
              <a key={d.id} className="newtech-card" href={d.url} target="_blank" rel="noreferrer">
                <div className="newtech-top">
                  <span className="newtech-icon">{meta.icon}</span>
                  <h3>{d.name}</h3>
                  <span className="badge rising">{meta.label}</span>
                </div>
                {d.description && <p className="newtech-tagline">“{d.description}”</p>}
                {d.summary && <p className="newtech-summary">{d.summary}</p>}
                <div className="newtech-meta">
                  <span>{d.source} · {timeAgo(d.first_seen)}</span>
                  <button
                    className="chat-trigger"
                    title={`Chat with the AI about ${d.name}`}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setChatFor(d) }}
                  >
                    💬 ask AI
                  </button>
                </div>
              </a>
            )
          })}
        </div>
      )}
      {chatFor && <DiscoveryChatModal discovery={chatFor} onClose={() => setChatFor(null)} />}
    </section>
  )
}
