'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { asset } from '@/lib/paths'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const POSE_POSITIONS = {
  idle: '0% 0%',
  wave: '100% 0%',
  'step-left': '0% 100%',
  'step-right': '100% 100%',
}
type Pose = keyof typeof POSE_POSITIONS

function motionIsPaused() {
  return (
    document.documentElement.dataset.motion === 'paused' ||
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  )
}

export default function DeskCompanion() {
  const [pose, setPose] = useState<Pose>('idle')
  const [greetings, setGreetings] = useState(0)
  const timer = useRef<number | null>(null)
  const messageId = useId()

  function stopWave() {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    setPose('idle')
  }

  useEffect(() => {
    const preference = window.matchMedia(REDUCED_MOTION_QUERY)
    function respectMotionPreference() {
      if (motionIsPaused()) stopWave()
    }

    const observer = new MutationObserver(respectMotionPreference)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion'],
    })
    preference.addEventListener('change', respectMotionPreference)
    return () => {
      observer.disconnect()
      preference.removeEventListener('change', respectMotionPreference)
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  function sayHello() {
    setGreetings((count) => count + 1)
    stopWave()
    if (motionIsPaused()) return
    setPose('wave')
    timer.current = window.setTimeout(stopWave, 1800)
  }

  const message =
    greetings === 0
      ? 'Click to say hello'
      : greetings % 2 === 1
        ? "Hey, I'm Ahamed."
        : "Come see what I'm thinking about."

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
      </button>
      <div className="companion-bubble" id={messageId} role="status">
        <span>{message}</span>
        {greetings > 1 && (
          <a className="companion-note-link" href="#daily-highlight">
            Read the note <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
    </div>
  )
}
