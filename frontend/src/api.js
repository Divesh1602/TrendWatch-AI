const BASE = import.meta.env.VITE_API_BASE || '/api'

async function get(path) {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`${path} failed: ${res.status}`)
  return res.json()
}

async function send(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}))
    throw new Error(detail.detail || `${path} failed: ${res.status}`)
  }
  return res.json()
}

export const api = {
  health: () => get('/health'),
  articles: (params = {}) => get(`/articles?${new URLSearchParams(params)}`),
  trends: (windowHours = 24) => get(`/trends?window_hours=${windowHours}`),
  trendHistory: (topic, days = 7) => get(`/trends/${encodeURIComponent(topic)}?days=${days}`),
  insight: (topic) => get(`/trends/${encodeURIComponent(topic)}/insight`),
  digest: (period) => get(`/digest?period=${period}`),
  notifications: (topics) => get(`/notifications?topics=${encodeURIComponent(topics.join(','))}`),
  topics: () => get('/topics'),
  discoveries: (days = 14) => get(`/discoveries?days=${days}`),
  research: (q) => get(`/research?q=${encodeURIComponent(q)}`),
  stackReport: (topics) => get(`/stack-report?topics=${encodeURIComponent(topics.join(','))}`),
  compare: (a, b) => get(`/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`),
  addCustomTopic: (name) => send('POST', '/custom-topics', { name }),
  deleteCustomTopic: (name) => send('DELETE', `/custom-topics/${encodeURIComponent(name)}`),
  subscriptions: () => get('/subscriptions'),
  addSubscription: (target) => send('POST', '/subscriptions', { target }),
  deleteSubscription: (id) => send('DELETE', `/subscriptions/${id}`),
  sendSubscriptionNow: (id) => send('POST', `/subscriptions/${id}/send`),
  refresh: async () => {
    const res = await fetch(`${BASE}/refresh`, { method: 'POST' })
    if (!res.ok) throw new Error('refresh failed')
    return res.json()
  },
  chat: async (payload) => {
    const res = await fetch(`${BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error('chat failed')
    return res.json()
  },
}
