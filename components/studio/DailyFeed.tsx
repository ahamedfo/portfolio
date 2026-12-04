'use client'

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { dailyEntries, type DailyEntry } from '@/lib/daily'
import { fetchPublicFeed, mergeDailyEntries } from '@/lib/public-daily-feed.mjs'

const REFRESH_MS = 60_000
const RETRY_FLOOR_MS = 15_000
const REQUEST_TIMEOUT_MS = 10_000

function snapshot(entries: DailyEntry[]) {
  return {
    entries,
    latest: entries.find(note => note.date === entries[0]?.date && note.featured) ?? entries[0],
  }
}

const DailyFeedContext = createContext(snapshot(dailyEntries))

/** One public, read-only feed shared across the home page and notebook. */
export function DailyFeedProvider({ children }: { children: ReactNode }) {
  const [published, setPublished] = useState<DailyEntry[]>([])

  useEffect(() => {
    let disposed = false
    let timer: number | undefined
    let request: AbortController | null = null
    let lastAttempt = 0

    function schedule(delay = REFRESH_MS) {
      window.clearTimeout(timer)
      if (!disposed && document.visibilityState === 'visible') timer = window.setTimeout(refresh, delay)
    }

    async function refresh() {
      if (disposed || request || document.visibilityState !== 'visible') return
      const elapsed = Date.now() - lastAttempt
      if (elapsed < RETRY_FLOOR_MS) {
        schedule(RETRY_FLOOR_MS - elapsed)
        return
      }
      lastAttempt = Date.now()
      const controller = new AbortController()
      request = controller
      const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
      try {
        const next = await fetchPublicFeed(controller.signal)
        if (!disposed) setPublished(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next)
      } catch {
        // Static content and the last valid public response remain available.
      } finally {
        window.clearTimeout(timeout)
        request = null
        schedule()
      }
    }

    function syncVisibility() {
      if (document.visibilityState !== 'visible') {
        window.clearTimeout(timer)
        request?.abort()
      } else {
        void refresh()
      }
    }

    document.addEventListener('visibilitychange', syncVisibility)
    window.addEventListener('focus', syncVisibility)
    void refresh()
    return () => {
      disposed = true
      window.clearTimeout(timer)
      request?.abort()
      document.removeEventListener('visibilitychange', syncVisibility)
      window.removeEventListener('focus', syncVisibility)
    }
  }, [])

  const value = useMemo(() => snapshot(mergeDailyEntries(dailyEntries, published)), [published])
  return <DailyFeedContext.Provider value={value}>{children}</DailyFeedContext.Provider>
}

export function useDailyFeed() {
  return useContext(DailyFeedContext)
}
