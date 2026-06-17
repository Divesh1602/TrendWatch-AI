import { Routes, Route } from 'react-router-dom'
import './v2.css'
import AppLayout from './layout/AppLayout'
import Dashboard from './pages/Dashboard'
import Trends from './pages/Trends'
import Analytics from './pages/Analytics'
import Digest from './pages/Digest'
import LaunchesPage from './pages/Launches'
import Settings from './pages/Settings'

export default function AppV2() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="trends" element={<Trends />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="digest" element={<Digest />} />
        <Route path="launches" element={<LaunchesPage />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
