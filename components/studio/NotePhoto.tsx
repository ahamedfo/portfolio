import Image from 'next/image'
import type { DailyEntry } from '@/lib/daily'
import { asset } from '@/lib/paths'

export default function NotePhoto({
  image,
}: {
  image: NonNullable<DailyEntry['image']>
}) {
  return (
    <figure className="note-photo">
      <Image
        src={asset(image.src)}
        alt={image.alt}
        width={image.width}
        height={image.height}
      />
      <figcaption>{image.caption}</figcaption>
    </figure>
  )
}
