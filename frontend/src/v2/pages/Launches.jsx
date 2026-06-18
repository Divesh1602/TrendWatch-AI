import { useOutletContext } from 'react-router-dom'
import { PageMasthead } from '../components/primitives'
import Launches from '../components/Launches'

export default function LaunchesPage() {
  const { discoveries, loading } = useOutletContext()

  if (loading && !discoveries.length) {
    return <div className="py-32 text-center font-serif text-base italic text-faint">Scanning for new launches…</div>
  }

  return (
    <div className="v2-rise flex flex-col gap-7">
      <PageMasthead
        kicker="Section — Off the Press"
        title="Launches"
        dek="Brand-new tools, apps and AI models spotted in the last two weeks."
      />
      <Launches discoveries={discoveries} />
    </div>
  )
}
