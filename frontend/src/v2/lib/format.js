// Shared presentation logic for the redesign. Data shapes mirror the API
// (see backend/app/schemas.py): trends carry mentions/previous_mentions/
// growth/sentiment/hype_score/status; history points carry date/mentions/
// sentiment.

const DISPLAY_NAMES = {
  ai: 'AI', llm: 'LLMs', aws: 'AWS', gcp: 'Google Cloud', 'c++': 'C++',
  nodejs: 'Node.js', nextjs: 'Next.js', vscode: 'VS Code', devops: 'DevOps',
  graphql: 'GraphQL', wasm: 'WebAssembly', rag: 'RAG', web3: 'Web3',
  openai: 'OpenAI', sqlite: 'SQLite', postgres: 'PostgreSQL', mongodb: 'MongoDB',
  fastapi: 'FastAPI', javascript: 'JavaScript', typescript: 'TypeScript',
  'machine-learning': 'Machine Learning', agents: 'AI Agents',
}

export const displayName = (topic = '') =>
  DISPLAY_NAMES[topic] || topic.charAt(0).toUpperCase() + topic.slice(1)

// status → label + whether it reads as upward momentum
export const STATUS = {
  hot: { label: 'On fire', short: 'Hot', rising: true },
  rising: { label: 'Rising', short: 'Rising', rising: true },
  cooling: { label: 'Cooling', short: 'Cooling', rising: false },
  steady: { label: 'Steady', short: 'Steady', rising: false },
}

export const statusMeta = (status) => STATUS[status] || STATUS.steady

// growth is a fraction (0.34 → +34%); format as a signed percentage.
export function growthPct(growth) {
  const pct = Math.round((growth || 0) * 100)
  return `${pct >= 0 ? '+' : ''}${pct}%`
}

// hype_score is unbounded (mentions·(1+growth)·(1+sentiment)), so a gauge has
// to be relative: rank each trend against the strongest in the loaded set.
export function momentum(trend, peers = []) {
  const max = Math.max(...peers.map((t) => t.hype_score || 0), trend.hype_score || 1)
  return max > 0 ? Math.min((trend.hype_score || 0) / max, 1) : 0
}

// sentiment is -1..1. We don't shout positive; we flag caution.
export function sentimentLabel(s) {
  if (s > 0.25) return 'Strongly positive'
  if (s > 0.05) return 'Positive'
  if (s < -0.25) return 'Strongly negative'
  if (s < -0.05) return 'Wary'
  return 'Neutral'
}

export function compactNumber(n) {
  if (n == null) return '—'
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}k`
  return `${n}`
}

export function relativeTime(iso) {
  if (!iso) return ''
  const then = new Date(iso).getTime()
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.round(hrs / 24)}d ago`
}

// Source presentation for the Signals lanes / badges.
export const SOURCE_META = {
  hackernews: { label: 'Hacker News', tag: 'HN' },
  'hacker news': { label: 'Hacker News', tag: 'HN' },
  hn: { label: 'Hacker News', tag: 'HN' },
  reddit: { label: 'Reddit', tag: 'RD' },
  github: { label: 'GitHub', tag: 'GH' },
  devto: { label: 'dev.to', tag: 'DV' },
  'dev.to': { label: 'dev.to', tag: 'DV' },
  techcrunch: { label: 'TechCrunch', tag: 'TC' },
  producthunt: { label: 'Product Hunt', tag: 'PH' },
  'product hunt': { label: 'Product Hunt', tag: 'PH' },
}

export function sourceMeta(source = '') {
  const key = source.toLowerCase().trim()
  return SOURCE_META[key] || { label: source || 'Source', tag: (source[0] || '?').toUpperCase() }
}
