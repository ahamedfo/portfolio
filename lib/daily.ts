import feed from '@/content/daily.json'

export type DailyEntry = {
  id: string
  date: string
  kind: 'build' | 'research' | 'learn' | 'publish'
  title: string
  summary: string
  detail: string
  stage: 'note' | 'prototype' | 'pilot' | 'production' | 'released'
  tags: string[]
  links: { label: string; url: string }[]
  featured: boolean
  image?: {
    src: string
    alt: string
    caption: string
    width: number
    height: number
  }
}

export const dailyEntries = ([...feed.entries] as DailyEntry[]).sort((a, b) =>
  b.date.localeCompare(a.date),
)
export const latestHighlight =
  dailyEntries.find((entry) => entry.date === dailyEntries[0]?.date && entry.featured) ?? dailyEntries[0]

export function noteDate(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`))
}

export const kindLabels: Record<DailyEntry['kind'], string> = {
  build: 'Building',
  research: 'Research',
  learn: 'Learning',
  publish: 'Sharing',
}
