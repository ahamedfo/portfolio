'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import DeskCompanion, { COMPANION_ASSETS, type CompanionClip, type CompanionPhase } from './DeskCompanion'
import { type DailyEntry } from '@/lib/daily'
import { asset } from '@/lib/paths'
import NoteFreshness from './NoteFreshness'
import { MotionControl } from './StudioMotion'
import { Arrow } from './Icons'
import ShuffleDepthIcon from './ShuffleDepthIcon'

type CompanionStep = { frame: number; phase: CompanionPhase; duration: number }
type CompanionState = Pick<CompanionStep, 'frame' | 'phase'> & { clip: CompanionClip; animated: boolean }

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Ambient, curious, and picking actions all share the same scheduler.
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
const CURIOUS: CompanionStep[] = [
  { frame: 6, phase: 'curious', duration: 180 },
  { frame: 7, phase: 'curious', duration: 850 },
  { frame: 8, phase: 'curious', duration: 850 },
  { frame: 9, phase: 'curious', duration: 850 },
]
const RETURN_TO_WORK: CompanionStep[] = [
  { frame: 13, phase: 'work', duration: 160 },
  { frame: 14, phase: 'work', duration: 160 },
  { frame: 15, phase: 'work', duration: 160 },
]
const PICK_SEQUENCE: CompanionStep[] = [80, 70, 70, 90, 100, 100, 110, 110, 110, 110, 110, 120, 130, 140, 180, 160]
  .map((duration, frame) => ({ frame, phase: 'picking', duration }))
const STILL: CompanionState = { clip: 'work', frame: 12, phase: 'idea', animated: false }

function motionAllowed() {
  return document.documentElement.dataset.motion !== 'paused' &&
    !window.matchMedia(REDUCED_MOTION_QUERY).matches
}

export default function TodayPanel({ entry, entries }: { entry: DailyEntry; entries: DailyEntry[] }) {
  const [companion, setCompanion] = useState<CompanionState>(STILL)
  const [pointerHovered, setPointerHovered] = useState(false)
  const replay = useRef<(() => void) | null>(null)
  const startPick = useRef<((destination: string) => boolean) | null>(null)
  const setInterest = useRef<((active: boolean) => void) | null>(null)
  const lastRandomId = useRef(entry.id)
  const companionStage = useRef<HTMLButtonElement>(null)
  const byDay = new Map<string, DailyEntry>()

  for (const note of entries) {
    if (!byDay.has(note.date) || note.featured) byDay.set(note.date, note)
  }
  const days = [...byDay.values()]
  const isPicking = companion.phase === 'picking'

  const navigateTo = useCallback((destination: string) => {
    if (destination.startsWith('#')) {
      // Explicit scrolling also handles picking the currently selected fragment.
      window.location.assign(destination)
      document.getElementById(destination.slice(1))?.scrollIntoView({
        block: 'start',
        behavior: motionAllowed() ? 'smooth' : 'instant',
      })
    } else {
      // Static hosting cannot recover a failed RSC fetch reliably.
      // Load the HTML document directly and preserve the chosen note's hash.
      window.location.assign(asset(destination))
    }
  }, [])

  useEffect(() => {
    let timer: number | undefined
    let stepIndex = 0
    let returning = false
    let spriteReady = false
    let pickReady = false
    let pickIndex = 0
    let pendingDestination: string | null = null
    let pointerInterested = false
    const preference = window.matchMedia(REDUCED_MOTION_QUERY)
    const sprite = new window.Image()
    const pickSprite = new window.Image()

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
      if (pendingDestination) {
        if (!canAnimate() || !pickReady) {
          finishPick()
          return
        }
        const step = PICK_SEQUENCE[pickIndex++]
        setCompanion({ clip: 'pick', frame: step.frame, phase: step.phase, animated: true })
        timer = window.setTimeout(pickIndex === PICK_SEQUENCE.length ? finishPick : advance, step.duration)
        return
      }
      if (!canAnimate()) {
        setCompanion(STILL)
        return
      }
      const sequence = returning ? RETURN_TO_WORK : pointerInterested ? CURIOUS : SEQUENCE
      const step = sequence[stepIndex]
      stepIndex += 1
      if (stepIndex === sequence.length) {
        stepIndex = sequence === CURIOUS ? 1 : 0
        returning = false
      }
      setCompanion({ clip: 'work', frame: step.frame, phase: step.phase, animated: true })
      timer = window.setTimeout(advance, step.duration)
    }

    function restart() {
      if (pendingDestination) return
      stepIndex = 0
      returning = false
      advance()
    }

    function finishPick() {
      const destination = pendingDestination
      pendingDestination = null
      restart()
      if (destination) navigateTo(destination)
    }

    function syncMotion() {
      if (pendingDestination) {
        finishPick()
      } else {
        restart()
      }
    }

    replay.current = restart
    startPick.current = (destination) => {
      if (pendingDestination) return false
      stop()
      pendingDestination = destination
      pickIndex = 0
      if (canAnimate() && pickReady && companionStage.current) {
        const bounds = companionStage.current.getBoundingClientRect()
        const topInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
        if (bounds.top < topInset || bounds.bottom > window.innerHeight) {
          companionStage.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
        }
      }
      advance()
      return true
    }
    setInterest.current = (active) => {
      const wasInterested = pointerInterested
      pointerInterested = active
      if (pendingDestination || wasInterested === pointerInterested) return
      stepIndex = 0
      returning = !pointerInterested
      advance()
    }
    sprite.onload = () => {
      spriteReady = true
      restart()
    }
    sprite.src = asset(COMPANION_ASSETS.work)
    pickSprite.onload = () => { pickReady = true }
    pickSprite.src = asset(COMPANION_ASSETS.pick)

    const observer = new MutationObserver(syncMotion)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    preference.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', syncMotion)

    return () => {
      stop()
      replay.current = null
      startPick.current = null
      setInterest.current = null
      sprite.onload = null
      pickSprite.onload = null
      observer.disconnect()
      preference.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', syncMotion)
    }
  }, [navigateTo])

  function pickRandomDay(event: MouseEvent<HTMLAnchorElement>) {
    // Modified and auxiliary clicks retain the real native link destination.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !startPick.current) return
    event.preventDefault()
    const alternatives = days.filter(note => note.id !== lastRandomId.current)
    const choices = alternatives.length ? alternatives : days
    const chosen = choices[Math.floor(Math.random() * choices.length)] ?? entry
    const destination = chosen.id === entry.id ? '#daily-highlight' : `/notes#${chosen.id}`
    if (startPick.current(destination)) lastRandomId.current = chosen.id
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
        <DeskCompanion stageRef={companionStage} clip={companion.clip} frame={companion.frame} phase={companion.phase} animated={companion.animated} onReplay={() => replay.current?.()} />
      </div>
      <a
        className="notebook-random"
        href={days.length < 2 ? '#daily-highlight' : asset('/notes')}
        aria-busy={isPicking}
        data-picking={isPicking}
        data-hovered={pointerHovered}
        data-animated={companion.animated}
        onClick={pickRandomDay}
        onPointerEnter={event => {
          if (event.pointerType === 'touch') return
          setPointerHovered(true)
          setInterest.current?.(true)
        }}
        onPointerLeave={() => {
          setPointerHovered(false)
          setInterest.current?.(false)
        }}
        onPointerCancel={() => {
          setPointerHovered(false)
          setInterest.current?.(false)
        }}
      >
        <ShuffleDepthIcon active={pointerHovered && companion.animated} />
        <span className="notebook-random-label">{isPicking ? 'Picking a thought' : "Pick a random day's thought"}</span>
        <Arrow />
      </a>
      <p className="sr-only" role="status">{isPicking ? 'Picking a day from the notebook.' : ''}</p>
      <div className="today-panel-bottom">
        <span>{days.length} {days.length === 1 ? 'day' : 'days'} in the notebook.</span>
        <MotionControl />
      </div>
    </aside>
  )
}
