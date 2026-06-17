import { useState } from 'react'
import { discoveryArt, topicArt } from '../lib/topicArt'

// A curated photo (from public/topics) over a category gradient. Resolve art by
// `topic` (trends) or `category` (launch discoveries). If the image is missing
// or fails to load, the gradient + icon show instead, so it never looks broken.
export default function TopicImage({ topic, category, className = '', overlay = true }) {
  const { from, via, to, Icon, image } = category ? discoveryArt(category) : topicArt(topic)
  const [broken, setBroken] = useState(false)

  return (
    <div
      className={`relative overflow-hidden bg-surface-2 ${className}`}
      style={{ background: `linear-gradient(135deg, ${from}, ${via} 48%, ${to})` }}
    >
      {image && !broken ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
        />
      ) : (
        <Icon className="absolute -right-4 top-1/2 size-40 -translate-y-1/2 text-white/15" strokeWidth={1.25} />
      )}
      {overlay && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />
      )}
    </div>
  )
}
