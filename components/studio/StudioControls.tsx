'use client'

import { useEffect, useState } from 'react'

const THEME_STORAGE_KEY = 'ahamed-studio-theme'

export function ThemeSwitch() {
  const [isLight, setIsLight] = useState(false)
  useEffect(() => {
    let theme: string | null = null
    try {
      theme = localStorage.getItem(THEME_STORAGE_KEY)
    } catch {
      /* Storage can be disabled. */
    }
    if (theme === 'light') {
      document.documentElement.dataset.theme = 'light'
      setIsLight(true)
    }
  }, [])
  function toggle() {
    const nextIsLight = !isLight
    const theme = nextIsLight ? 'light' : 'dark'
    setIsLight(nextIsLight)
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      /* Works without persistence. */
    }
  }
  return (
    <button
      className="theme-switch"
      type="button"
      onClick={toggle}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Lights off' : 'Lights on'}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}

export function NewYorkClock() {
  const [time, setTime] = useState<string | null>(null)
  useEffect(() => {
    const update = () =>
      setTime(
        new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
          timeZone: 'America/New_York',
        }).format(new Date()),
      )
    update()
    const timer = window.setInterval(update, 60000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <span className="ny-clock">
      <span className="clock-dot" aria-hidden="true" />
      New York<span className="clock-time">{time ?? 'Eastern time'}</span>
    </span>
  )
}
