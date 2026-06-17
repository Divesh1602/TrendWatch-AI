import { SectionHeader } from '../components/primitives'
import DigestPanel from '../components/DigestPanel'

export default function Digest() {
  return (
    <div className="v2-rise flex flex-col gap-7">
      <SectionHeader
        eyebrow="The briefing"
        title="Digest"
        action={<span className="text-sm text-faint">AI-written from the headlines</span>}
      />
      {/* Single panel with a Today / This week toggle. */}
      <DigestPanel />
    </div>
  )
}
