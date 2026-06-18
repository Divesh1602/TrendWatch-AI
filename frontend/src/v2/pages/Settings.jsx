import { useOutletContext } from 'react-router-dom'
import { PageMasthead } from '../components/primitives'
import StackTracker from '../components/StackTracker'
import DeliveryPanel from '../components/DeliveryPanel'

export default function Settings() {
  const { tracked, setTracked } = useOutletContext()

  return (
    <div className="v2-rise flex flex-col gap-8">
      <PageMasthead
        kicker="Section — The Masthead"
        title="Settings"
        dek="Set the stack you follow and where the briefing gets delivered."
      />
      <StackTracker tracked={tracked} onChange={setTracked} />
      <DeliveryPanel />
    </div>
  )
}
