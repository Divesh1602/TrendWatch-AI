import { PageMasthead } from '../components/primitives'
import DigestPanel from '../components/DigestPanel'

export default function Digest() {
  return (
    <div className="v2-rise flex flex-col gap-7">
      <PageMasthead
        kicker="Section — The Briefing"
        title="Digest"
        dek="The day's and the week's signal, written up by the AI desk from the headlines."
      />
      {/* Single panel with a Today / This week toggle. */}
      <DigestPanel />
    </div>
  )
}
