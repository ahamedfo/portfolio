'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import DeskCompanion, { type CompanionPhase } from './DeskCompanion'
import { type DailyEntry } from '@/lib/daily'
import { asset } from '@/lib/paths'
import NoteFreshness from './NoteFreshness'
import { MotionControl } from './StudioMotion'
import { Arrow } from './Icons'

type CompanionStep = { frame: number; phase: CompanionPhase; duration: number }
type CompanionState = Pick<CompanionStep, 'frame' | 'phase'> & { animated: boolean }

// The pauses and hand transitions belong to one story, not separate idle timers.
const SEQUENCE: CompanionStep[] = [
  ...Array.from({ length: 20 }, (_, index) => ({ frame: index % 4, phase: 'work' as const, duration: 240 })),
  { frame: 4, phase: 'thinking', duration: 480 },
  { frame: 5, phase: 'thinking', duration: 280 },
  { frame: 6, phase: 'thinking', duration: 180 },
  { frame: 7, phase: 'thinking', duration: 900 },
  { frame: 8, phase: 'thinking', duration: 650 },
  { frame: 9, phase: 'thinking', duration: 600 },
  { frame: 10, phase: 'thinking', duration: 320 },
  { frame: 11, phase: 'idea', duration: 440 },
  { frame: 12, phase: 'idea', duration: 7200 },
  { frame: 13, phase: 'idea', duration: 220 },
  { frame: 14, phase: 'work', duration: 220 },
  { frame: 15, phase: 'work', duration: 220 },
]
const STILL: CompanionState = { frame: 12, phase: 'idea', animated: false }

export default function TodayPanel({ entry, entries }: { entry: DailyEntry; entries: DailyEntry[] }) {
  const [companion, setCompanion] = useState<CompanionState>(STILL)
  const replay = useRef<(() => void) | null>(null)
  const lastRandomId = useRef(entry.id)
  const router = useRouter()
  const byDay = new Map<string, DailyEntry>()

  for (const note of entries) {
    if (!byDay.has(note.date) || note.featured) byDay.set(note.date, note)
  }
  const days = [...byDay.values()]

  useEffect(() => {
    let timer: number | undefined
    let stepIndex = 0
    let spriteReady = false
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sprite = new window.Image()

    function stop() {
      window.clearTimeout(timer)
      timer = undefined
    }

    function canAnimate() {
      return spriteReady && !preference.matches &&
        document.documentElement.dataset.motion !== 'paused' &&
        document.visibilityState === 'visible'
    }

    function advance() {
      stop()
      if (!canAnimate()) {
        setCompanion(STILL)
        return
      }
      const step = SEQUENCE[stepIndex]
      stepIndex = (stepIndex + 1) % SEQUENCE.length
      setCompanion({ frame: step.frame, phase: step.phase, animated: true })
      timer = window.setTimeout(advance, step.duration)
    }

    function restart() {
      stepIndex = 0
      advance()
    }

    replay.current = restart
    sprite.onload = () => {
      spriteReady = true
      restart()
    }
    sprite.src = asset('/ahamed-work-think.png')

    const observer = new MutationObserver(restart)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    preference.addEventListener('change', restart)
    document.addEventListener('visibilitychange', restart)

    return () => {
      stop()
      replay.current = null
      sprite.onload = null
      observer.disconnect()
      preference.removeEventListener('change', restart)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [])

  function pickRandomDay(event: MouseEvent<HTMLAnchorElement>) {
    // Keep a useful native destination for modified clicks and without JavaScript.
    if (days.length < 2 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const alternatives = days.filter(note => note.id !== lastRandomId.current)
    const chosen = alternatives[Math.floor(Math.random() * alternatives.length)]
    lastRandomId.current = chosen.id
    router.push(chosen.id === entry.id ? '#daily-highlight' : `/notes#${chosen.id}`)
  }

  return (
    <aside className="today-panel today-panel-thought" aria-label="The latest thought on my desk">
      <div className="today-panel-top">
        <NoteFreshness date={entry.date} />
        <span className="today-edition">A window into my notebook</span>
      </div>
      <div className="thought-scene" data-phase={companion.phase} data-animated={companion.animated}>
        <a className="thought-bubble" href="#daily-highlight" aria-label="Read the latest thought below">
          <span className="thought-bubble-content">
            <span className="thought-bubble-label"><NoteFreshness date={entry.date} variant="heading" /></span>
            <span className="thought-bubble-title">{entry.title}</span>
            <span className="thought-bubble-prompt">Click me <svg className="thought-down-arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3v13m-5-5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          </span>
          <span className="thought-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="thought-trail" aria-hidden="true"><i /><i /><i /></span>
        </a>
        <DeskCompanion frame={companion.frame} phase={companion.phase} animated={companion.animated} onReplay={() => replay.current?.()} />
      </div>
      <a className="notebook-random" href={days.length < 2 ? '#daily-highlight' : asset('/notes')} onClick={pickRandomDay}>
        <svg className="notebook-random-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c2 0 3-2 4-4m2-2c1-2 2-4 4-4h3m-3-3 3 3-3 3m0 4 3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span>Pick a random day's thought</span>
        <Arrow />
      </a>
      <div className="today-panel-bottom">
        <span>{days.length} {days.length === 1 ? 'day' : 'days'} in the notebook.</span>
        <MotionControl />
      </div>
    </aside>
  )
}
