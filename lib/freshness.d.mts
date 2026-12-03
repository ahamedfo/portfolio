export type NoteDateRelation = 'dated' | 'today' | 'yesterday' | 'past' | 'future'

export type NoteDateDescription = {
  date: string
  relation: NoteDateRelation
  fullDate: string
  compactDate: string
  badgeLabel: string
  shortLabel: string
  heading: string
}

export function newYorkCalendarDate(now: Date): string
export function describeNoteFreshness(date: string, now?: Date | null): NoteDateDescription
