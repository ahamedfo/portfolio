import Image from 'next/image'
import type { DailyEntry } from '@/lib/daily'
import { asset } from '@/lib/paths'

export default function NotePhoto({
  image,
  compact = false,
}: {
  image: NonNullable<DailyEntry['image']>
  compact?: boolean
}) {
  return (
    <figure className={`note-photo ${compact ? 'note-photo-compact' : ''}`}>
      <Image
        src={asset(image.src)}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes="(max-width: 560px) 100vw, 850px"
      />
      {!compact && <figcaption>{image.caption}</figcaption>}
    </figure>
  )
}
