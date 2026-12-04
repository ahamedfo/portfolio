import type { DailyEntry } from './daily'

export const PUBLIC_NOTEBOOK_ORIGIN: string
export const PUBLIC_FEED_URL: string
export function publicPhotoUrl(path: unknown): string | null
export function parsePublicFeed(value: unknown): DailyEntry[]
export function mergeDailyEntries(fallback: DailyEntry[], published: DailyEntry[]): DailyEntry[]
export function fetchPublicFeed(signal: AbortSignal, fetcher?: typeof fetch): Promise<DailyEntry[]>
