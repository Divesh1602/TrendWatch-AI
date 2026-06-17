import {
  Atom,
  Binary,
  Blocks,
  Boxes,
  Brain,
  Cloud,
  Code2,
  Container,
  Cpu,
  Database,
  Hexagon,
  Layers,
  Server,
  Shield,
  Smartphone,
  Sparkles,
} from 'lucide-react'

// Curated, self-contained art per topic — a rich gradient + a clean icon —
// instead of scraped feed thumbnails. Each category gets a distinct palette so
// the grid reads as varied and lively while staying on-brand (deep, not neon).

// Each category has a curated photo (in public/topics) plus a gradient + icon
// used as a fallback if the image is missing.
const CATEGORY = {
  ai: { from: '#6d5df6', via: '#8b5cf6', to: '#d946ef', Icon: Brain, image: '/topics/ai.jpg' },
  agents: { from: '#7c3aed', via: '#a855f7', to: '#ec4899', Icon: Sparkles, image: '/topics/agents.jpg' },
  cloud: { from: '#3b56d9', via: '#4f46e5', to: '#6366f1', Icon: Cloud, image: '/topics/cloud.jpg' },
  language: { from: '#0e7490', via: '#0d9488', to: '#14b8a6', Icon: Code2, image: '/topics/code.jpg' },
  framework: { from: '#2563eb', via: '#6366f1', to: '#8b5cf6', Icon: Boxes, image: '/topics/framework.jpg' },
  data: { from: '#b45309', via: '#d97706', to: '#f59e0b', Icon: Database, image: '/topics/data.jpg' },
  devops: { from: '#475569', via: '#4f46e5', to: '#6366f1', Icon: Container, image: '/topics/hardware.jpg' },
  web3: { from: '#a21caf', via: '#c026d3', to: '#e879f9', Icon: Hexagon, image: '/topics/network.jpg' },
  hardware: { from: '#334155', via: '#475569', to: '#64748b', Icon: Cpu, image: '/topics/hardware.jpg' },
  mobile: { from: '#0369a1', via: '#0284c7', to: '#6366f1', Icon: Smartphone, image: '/topics/mobile.jpg' },
  security: { from: '#9f1239', via: '#be123c', to: '#f43f5e', Icon: Shield, image: '/topics/security.jpg' },
  infra: { from: '#3f3f46', via: '#52525b', to: '#6366f1', Icon: Server, image: '/topics/cloud.jpg' },
  default: { from: '#5b51c9', via: '#7c3aed', to: '#a855f7', Icon: Atom, image: '/topics/network.jpg' },
}

const TOPIC_CATEGORY = {
  ai: 'ai', llm: 'ai', 'machine-learning': 'ai', rag: 'ai', openai: 'ai', anthropic: 'ai',
  gpt: 'ai', claude: 'ai', gemini: 'ai', 'gpt-5': 'ai',
  agents: 'agents',
  aws: 'cloud', gcp: 'cloud', azure: 'cloud', cloud: 'cloud', google: 'cloud', vercel: 'cloud',
  python: 'language', javascript: 'language', typescript: 'language', rust: 'language',
  go: 'language', golang: 'language', java: 'language', 'c++': 'language', swift: 'language',
  kotlin: 'language', ruby: 'language', php: 'language', zig: 'language',
  react: 'framework', vue: 'framework', svelte: 'framework', angular: 'framework',
  nextjs: 'framework', nodejs: 'framework', django: 'framework', fastapi: 'framework',
  laravel: 'framework', graphql: 'framework', rails: 'framework',
  postgres: 'data', mongodb: 'data', sqlite: 'data', database: 'data', redis: 'data', mysql: 'data',
  docker: 'devops', kubernetes: 'devops', devops: 'devops', terraform: 'devops',
  web3: 'web3', blockchain: 'web3', crypto: 'web3', ethereum: 'web3',
  apple: 'hardware', hardware: 'hardware', chip: 'hardware', nvidia: 'hardware', wasm: 'hardware',
  android: 'mobile', ios: 'mobile', flutter: 'mobile',
  security: 'security', graphene: 'security', grapheneos: 'security',
  linux: 'infra', vscode: 'infra', git: 'infra',
}

export function topicArt(topic = '') {
  const key = TOPIC_CATEGORY[topic.toLowerCase()] || 'default'
  return CATEGORY[key] || CATEGORY.default
}

// Discovery categories (from the backend) → art category.
const DISCOVERY_MAP = {
  'ai-model': 'ai',
  'dev-tool': 'language',
  framework: 'framework',
  library: 'framework',
  app: 'mobile',
  hardware: 'hardware',
  platform: 'cloud',
  other: 'default',
}

export function discoveryArt(category = '') {
  return CATEGORY[DISCOVERY_MAP[category] || 'default'] || CATEGORY.default
}

export { Atom, Binary, Blocks, Layers } // re-export for convenience if needed
