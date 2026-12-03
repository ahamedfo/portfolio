'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { asset } from '@/lib/paths'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const POSE_POSITIONS = {
  idle: '0% 0%',
  wave: '100% 0%',
  working: '0% 0%',
  'step-left': '0% 100%',
  'step-right': '100% 100%',
}
type Pose = keyof typeof POSE_POSITIONS

// These are decorative character actions, never a report of Ahamed's activity.
const AMBIENT_ACTIONS: { pose: Pose; duration: number }[] = [
  { pose: 'idle', duration: 9000 },
  { pose: 'working', duration: 6200 },
  { pose: 'idle', duration: 10500 },
  { pose: 'wave', duration: 1800 },
]

export default function DeskCompanion() {
  const [pose, setPose] = useState<Pose>('idle')
  const [hasGreeted, setHasGreeted] = useState(false)
  const greet = useRef<(() => void) | null>(null)
  const messageId = useId()

  useEffect(() => {
    let timer: number | undefined
    let nextAction = 0
    const preference = window.matchMedia(REDUCED_MOTION_QUERY)

    function motionIsPaused() {
      return (
        document.documentElement.dataset.motion === 'paused' ||
        preference.matches ||
        document.visibilityState !== 'visible'
      )
    }

    function clearTimer() {
      window.clearTimeout(timer)
      timer = undefined
    }

    function advance() {
      clearTimer()
      if (motionIsPaused()) {
        setPose('idle')
        return
      }
      const action = AMBIENT_ACTIONS[nextAction]
      nextAction = (nextAction + 1) % AMBIENT_ACTIONS.length
      setPose(action.pose)
      timer = window.setTimeout(advance, action.duration)
    }

    function sync() {
      nextAction = 0
      advance()
    }

    greet.current = () => {
      clearTimer()
      if (motionIsPaused()) {
        setPose('idle')
        return
      }
      setPose('wave')
      timer = window.setTimeout(sync, 1800)
    }

    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    })
    preference.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    sync()

    return () => {
      clearTimer()
      greet.current = null
      observer.disconnect()
      preference.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  function sayHello() {
    setHasGreeted(true)
    greet.current?.()
  }

  return (
    <div className="desk-companion" data-pose={pose}>
      <button
        type="button"
        className="companion-stage"
        aria-label="Say hello to Ahamed's desk companion"
        aria-describedby={messageId}
        title="Give him a wave"
        onClick={sayHello}
      >
        <span
          className="companion-sprite"
          aria-hidden="true"
          style={{
            backgroundImage: `url("${asset('/ahamed-companion.png')}")`,
            backgroundSize: '200% 200%',
            backgroundPosition: POSE_POSITIONS[pose],
          }}
        />
        {pose === 'working' && (
          <span className="companion-laptop" aria-hidden="true">
            <svg viewBox="0 0 80 52" fill="none">
              <rect x="9" y="3" width="62" height="40" rx="3" className="companion-laptop-screen" />
              <path d="m29 17-6 6 6 6m22-12 6 6-6 6m-7-14-6 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 43h72l-5 6H9l-5-6Z" className="companion-laptop-base" />
              <path className="companion-code-cursor" d="M48 34h8" stroke="currentColor" strokeWidth="2" />
            </svg>
          </span>
        )}
      </button>
      <div className="companion-bubble" id={messageId} role="status">
        <span>{hasGreeted ? "Hey, I'm Ahamed." : 'A little version of me.'}</span>
      </div>
    </div>
  )
}
