'use client'

import { useEffect, useState } from 'react'
import { describeNoteFreshness } from '@/lib/freshness.mjs'

type Props = {
  date: string
  variant?: 'badge' | 'heading' | 'short'
}

export default function NoteFreshness({ date, variant = 'badge' }: Props) {
  // A static export cannot know the visitor's current day until hydration.
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    let timer: number

    function refresh() {
      window.clearTimeout(timer)
      setNow(new Date())
      // Align with minute boundaries, including New York's midnight rollover.
      timer = window.setTimeout(refresh, 60_000 - (Date.now() % 60_000) + 25)
    }

    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') refresh()
    }

    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [])

  const freshness = describeNoteFreshness(date, now)
  const labels = {
    badge: freshness.badgeLabel,
    heading: freshness.heading,
    short: freshness.shortLabel,
  }

  return (
    <span
      className={`note-freshness note-freshness-${variant}`}
      data-current={freshness.relation === 'today' ? 'true' : 'false'}
      data-date-state={freshness.relation}
    >
      <time
        dateTime={date}
        title={`${freshness.fullDate} (New York calendar date)`}
      >
        {labels[variant]}
        {variant === 'heading' && (
          <span className="sr-only"> · {freshness.fullDate}</span>
        )}
      </time>
    </span>
  )
}
