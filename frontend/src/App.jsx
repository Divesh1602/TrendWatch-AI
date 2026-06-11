import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import Header from './components/Header.jsx'
import Notifications from './components/Notifications.jsx'
import TrendGrid from './components/TrendGrid.jsx'
import NewTech from './components/NewTech.jsx'
import DigestPanel from './components/DigestPanel.jsx'
import ArticleFeed from './components/ArticleFeed.jsx'
import StackTracker from './components/StackTracker.jsx'
import TopicModal from './components/TopicModal.jsx'
import Ticker from './components/Ticker.jsx'
import QuickStats from './components/QuickStats.jsx'
import Research from './components/Research.jsx'
import WeeklyMovers from './components/WeeklyMovers.jsx'
import DeliveryPanel from './components/DeliveryPanel.jsx'

const STORAGE_KEY = 'trendwatch.tracked'

const TABS = [
  { id: 'radar', icon: '📊', label: 'Trends', desc: "what's hot & why" },
  { id: 'launches', icon: '🚀', label: 'Launches', desc: 'brand-new tech' },
  { id: 'briefing', icon: '🧠', label: 'Briefing', desc: 'AI daily summary' },
  { id: 'news', icon: '📰', label: 'News', desc: 'stories, explained' },
  { id: 'research', icon: '🔎', label: 'Research', desc: 'ask & compare' },
]

export default function App() {
  const [view, setView] = useState('radar')
  const [health, setHealth] = useState(null)
  const [trends, setTrends] = useState([])
  const [articles, setArticles] = useState([])
  const [discoveries, setDiscoveries] = useState([])
  const [notifications, setNotifications] = useState([])
  const [openTopic, setOpenTopic] = useState(null)
  const [tracked, setTracked] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || ['react', 'python', 'ai']
    } catch {
      return ['react', 'python', 'ai']
    }
  })
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)

  const loadAll = useCallback(async () => {
    try {
      const [h, t, a, d] = await Promise.all([
        api.health(),
        api.trends(),
        api.articles({ limit: 60 }),
        api.discoveries(),
      ])
      setHealth(h)
      setTrends(t)
      setArticles(a)
      setDiscoveries(d)
      setError(null)
    } catch {
      setError("Can't reach the server right now — check your connection and try again.")
    }
  }, [])

  useEffect(() => {
    loadAll()
    const interval = setInterval(loadAll, 120000)
    return () => clearInterval(interval)
  }, [loadAll])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tracked))
    if (tracked.length === 0) {
      setNotifications([])
      return
    }
    api.notifications(tracked).then(setNotifications).catch(() => {})
  }, [tracked, trends])

  // Native desktop notifications when a tracked topic's alert changes
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    let prev = {}
    try { prev = JSON.parse(localStorage.getItem('trendwatch.lastAlerts')) || {} } catch { /* first run */ }
    for (const n of notifications) {
      if (n.level !== 'info' && prev[n.topic] !== n.message) {
        new Notification('TrendWatch AI', { body: n.message, tag: `tw-${n.topic}` })
      }
    }
    if (notifications.length) {
      localStorage.setItem(
        'trendwatch.lastAlerts',
        JSON.stringify(Object.fromEntries(notifications.map((n) => [n.topic, n.message]))),
      )
    }
  }, [notifications])

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await api.refresh()
      await loadAll()
    } catch {
      setError('Refresh failed — please try again in a moment.')
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="app">
      <Header health={health} onRefresh={handleRefresh} refreshing={refreshing} />
      <Ticker articles={articles} />
      {error && <div className="banner error">{error}</div>}

      <nav className="nav-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={view === t.id ? 'active' : ''}
            onClick={() => setView(t.id)}
          >
            <span className="nav-icon">{t.icon}</span>
            <span className="nav-text">
              <span className="nav-label">{t.label}</span>
              <span className="nav-desc">{t.desc}</span>
            </span>
          </button>
        ))}
      </nav>

      <main>
        {view === 'radar' && (
          <>
            <QuickStats trends={trends} discoveries={discoveries} onSelect={setOpenTopic} />
            <div className="radar-layout">
              <div>
                <TrendGrid trends={trends} onSelect={setOpenTopic} />
                <WeeklyMovers onSelect={setOpenTopic} />
              </div>
              <aside className="radar-side">
                <StackTracker tracked={tracked} onChange={setTracked} />
                <Notifications items={notifications} onInspect={setOpenTopic} />
              </aside>
            </div>
          </>
        )}
        {view === 'launches' && <NewTech discoveries={discoveries} />}
        {view === 'research' && <Research />}
        {view === 'briefing' && (
          <section className="section">
            <div className="columns briefing-columns">
              <DigestPanel />
              <DeliveryPanel />
            </div>
          </section>
        )}
        {view === 'news' && (
          <section className="section">
            <ArticleFeed articles={articles} onTopic={setOpenTopic} />
          </section>
        )}
      </main>

      {openTopic && <TopicModal topic={openTopic} onClose={() => setOpenTopic(null)} />}

      <footer>
        <span>TrendWatch AI — mission control for tech trends</span>
        <span>sources: hacker news · reddit · dev.to · techcrunch · product hunt</span>
      </footer>
    </div>
  )
}
