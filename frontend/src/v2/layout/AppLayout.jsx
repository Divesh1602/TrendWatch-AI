import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  LayoutDashboard,
  Newspaper,
  Rocket,
  Search,
  Settings,
  RefreshCw,
} from 'lucide-react'
import { useTrendData } from '../lib/useData'
import TopicModal from '../components/TopicModal'
import ResearchModal from '../components/ResearchModal'

const NAV = [
  { to: '/', end: true, icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/trends', icon: Activity, label: 'Trends' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/digest', icon: Newspaper, label: 'Digest' },
  { to: '/launches', icon: Rocket, label: 'Launches' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

// The rail sits at 76px and expands to 248px on hover. It's a fixed overlay
// (z-30) so expanding floats over the page instead of reserving width — the
// content keeps a constant 76px offset and never reflows. Labels fade in with
// the width via the named `group/sb` hover.
function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <div className="bg-grad flex size-8 shrink-0 items-center justify-center rounded-[10px] shadow-[0_0_24px_rgba(6,182,212,0.30)]">
        <Activity className="size-4 text-white" strokeWidth={2.5} />
      </div>
      <div className="whitespace-nowrap leading-tight opacity-0 transition-opacity duration-200 group-hover/sb:opacity-100">
        <div className="font-display text-sm font-semibold tracking-tight text-ink">TrendWatch</div>
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">Intelligence</div>
      </div>
    </div>
  )
}

function Sidebar() {
  return (
    <aside className="group/sb fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col overflow-hidden border-r border-hairline bg-canvas/70 px-4 py-6 backdrop-blur-xl transition-[width,box-shadow,background-color] duration-300 ease-out hover:w-[248px] hover:bg-canvas/95 hover:shadow-[0_24px_60px_rgba(15,23,42,0.12)] lg:flex">
      <Brand />
      <nav className="mt-10 flex flex-col gap-1">
        {NAV.map(({ to, end, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={label}
            className={({ isActive }) =>
              [
                'relative flex items-center gap-3 rounded-control px-[14px] py-2.5 text-sm transition-colors',
                isActive ? 'text-ink' : 'text-muted hover:bg-surface-2/60 hover:text-ink',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="bg-grad absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full" />
                )}
                <Icon className="size-[18px] shrink-0" strokeWidth={isActive ? 2.4 : 2} />
                <span
                  className={`whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sb:opacity-100 ${
                    isActive ? 'font-medium' : ''
                  }`}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto whitespace-nowrap px-[14px] font-mono text-[10px] uppercase tracking-[0.14em] text-faint opacity-0 transition-opacity duration-200 group-hover/sb:opacity-100">
        Measured, not guessed
      </div>
    </aside>
  )
}

// Compact bottom nav for mobile — the desktop sidebar isn't squeezed onto phones.
function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-canvas/90 backdrop-blur-xl lg:hidden">
      {NAV.map(({ to, end, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            [
              'flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px]',
              isActive ? 'text-accent' : 'text-faint',
            ].join(' ')
          }
        >
          <Icon className="size-[18px]" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function Topbar({ health, refreshing, onRefresh, onAsk }) {
  const live = health?.status === 'ok'
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-hairline bg-canvas/70 px-6 backdrop-blur-xl sm:px-8">
      <button
        onClick={onAsk}
        className="group flex items-center gap-2 rounded-control border border-hairline bg-surface px-3 py-2 text-sm text-faint transition-colors hover:border-hairline-strong hover:text-muted"
        title="Ask TrendWatch (research the live web)"
      >
        <Search className="size-4" />
        <span className="hidden sm:inline">Ask anything about trends…</span>
        <kbd className="tnum ml-2 hidden rounded border border-hairline px-1.5 text-[10px] text-faint sm:inline">⌘K</kbd>
      </button>

      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted sm:flex">
          <span className={`size-1.5 rounded-full ${live ? 'bg-grad' : 'bg-caution'}`} />
          {live ? `${health?.articles ?? 0} signals` : 'offline'}
        </span>
        <button
          onClick={onRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-control border border-hairline bg-surface px-3 py-2 text-sm text-muted transition-colors hover:border-hairline-strong hover:text-ink disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{refreshing ? 'Refreshing' : 'Refresh'}</span>
        </button>
      </div>
    </header>
  )
}

export default function AppLayout() {
  const data = useTrendData()
  const [openTopic, setOpenTopic] = useState(null)
  const [asking, setAsking] = useState(false)

  // ⌘K / Ctrl-K opens Ask from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setAsking(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const openTopicFn = useCallback((topic) => setOpenTopic(topic), [])

  return (
    <div className="v2-root">
      <Sidebar />
      <div className="lg:pl-[76px]">
        <Topbar
          health={data.health}
          refreshing={data.refreshing}
          onRefresh={data.refresh}
          onAsk={() => setAsking(true)}
        />
        {data.error && (
          <div className="mx-6 mt-4 rounded-control border border-caution/30 bg-caution/10 px-4 py-3 text-sm text-caution sm:mx-8">
            {data.error}
          </div>
        )}
        <main className="mx-auto w-full max-w-[1320px] px-6 pb-28 pt-10 sm:px-8 lg:pb-16">
          <Outlet context={{ ...data, openTopic: openTopicFn }} />
        </main>
      </div>
      <MobileNav />

      {openTopic && <TopicModal topic={openTopic} onClose={() => setOpenTopic(null)} />}
      {asking && <ResearchModal trends={data.trends} onClose={() => setAsking(false)} />}
    </div>
  )
}
