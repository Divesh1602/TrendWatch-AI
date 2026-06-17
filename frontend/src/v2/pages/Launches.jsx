import { useOutletContext } from 'react-router-dom'
import Launches from '../components/Launches'

export default function LaunchesPage() {
  const { discoveries, loading } = useOutletContext()

  if (loading && !discoveries.length) {
    return <div className="py-32 text-center text-sm text-faint">Scanning for new launches…</div>
  }

  return (
    <div className="v2-rise">
      <Launches discoveries={discoveries} />
    </div>
  )
}
