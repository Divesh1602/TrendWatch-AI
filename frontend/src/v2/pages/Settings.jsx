import { useOutletContext } from 'react-router-dom'
import { SectionHeader } from '../components/primitives'
import StackTracker from '../components/StackTracker'
import DeliveryPanel from '../components/DeliveryPanel'

export default function Settings() {
  const { tracked, setTracked } = useOutletContext()

  return (
    <div className="v2-rise flex flex-col gap-8">
      <SectionHeader eyebrow="Configuration" title="Settings" />
      <StackTracker tracked={tracked} onChange={setTracked} />
      <DeliveryPanel />
    </div>
  )
}
