import Image from 'next/image'
import type { DailyEntry } from '@/lib/daily'
import { asset } from '@/lib/paths'
import { publicPhotoUrl } from '@/lib/public-daily-feed.mjs'

export default function NotePhoto({
  image,
}: {
  image: NonNullable<DailyEntry['image']>
}) {
  const src = publicPhotoUrl(image.src) ?? (
    /^\/daily\/[a-z0-9][a-z0-9_-]{0,95}\.(?:png|jpe?g|webp)$/.test(image.src) ? asset(image.src) : null
  )
  if (!src) return null

  return (
    <figure className="note-photo">
      <Image
        src={src}
        unoptimized
        alt={image.alt}
        width={image.width}
        height={image.height}
      />
      <figcaption>{image.caption}</figcaption>
    </figure>
  )
}
