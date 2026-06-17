import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'

const TRACK_KEY = 'trendwatch.tracked'
const ALERT_KEY = 'trendwatch.lastAlerts'

function loadTracked() {
  try {
    return JSON.parse(localStorage.getItem(TRACK_KEY)) || ['react', 'python', 'ai']
  } catch {
    return ['react', 'python', 'ai']
  }
}

// One loader for the whole app, mirroring the legacy polling. Also owns the
// tracked-topics list, the notifications derived from it, and desktop alerts.
// Pages read all of this via the layout's Outlet context.
export function useTrendData() {
  const [health, setHealth] = useState(null)
  const [trends, setTrends] = useState([])
  const [articles, setArticles] = useState([])
  const [discoveries, setDiscoveries] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [tracked, setTracked] = useState(loadTracked)
  const [notifications, setNotifications] = useState([])

  const load = useCallback(async () => {
    try {
      const [h, t, a, d] = await Promise.all([
        api.health(),
        api.trends(),
        api.articles({ limit: 200 }),
        api.discoveries(),
      ])
      setHealth(h)
      setTrends(t)
      setArticles(a)
      setDiscoveries(d)
      setError(null)
    } catch {
      setError("Can't reach the server. Check that the backend is running, then try again.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const interval = setInterval(load, 120000)
    return () => clearInterval(interval)
  }, [load])

  // Persist tracked topics and re-derive notifications when they (or the trend
  // data) change.
  useEffect(() => {
    localStorage.setItem(TRACK_KEY, JSON.stringify(tracked))
    if (!tracked.length) {
      setNotifications([])
      return
    }
    api.notifications(tracked).then(setNotifications).catch(() => {})
  }, [tracked, trends])

  // Fire a desktop notification when a tracked topic's alert changes.
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    let prev = {}
    try {
      prev = JSON.parse(localStorage.getItem(ALERT_KEY)) || {}
    } catch {
      /* first run */
    }
    for (const n of notifications) {
      if (n.level !== 'info' && prev[n.topic] !== n.message) {
        new Notification('TrendWatch', { body: n.message, tag: `tw-${n.topic}` })
      }
    }
    if (notifications.length) {
      localStorage.setItem(
        ALERT_KEY,
        JSON.stringify(Object.fromEntries(notifications.map((n) => [n.topic, n.message]))),
      )
    }
  }, [notifications])

  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await api.refresh()
      await load()
    } catch {
      setError('Refresh failed. Give it a moment and try again.')
    } finally {
      setRefreshing(false)
    }
  }, [load])

  return {
    health,
    trends,
    articles,
    discoveries,
    error,
    loading,
    refreshing,
    refresh,
    tracked,
    setTracked,
    notifications,
  }
}
