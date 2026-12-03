'use client'

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'

const MOTION_STORAGE_KEY = 'ahamed-studio-motion'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
type MotionPreference = 'paused' | 'running'

function tiltAngle(position: number) {
  const degrees = Math.max(-1, Math.min(1, position * 2))
  return `${degrees.toFixed(3)}deg`
}

export function MotionControl() {
  const preference = useRef<MotionPreference>('running')
  const [isPaused, setIsPaused] = useState(false)
  const [isReduced, setIsReduced] = useState(false)

  useEffect(() => {
    try {
      if (localStorage.getItem(MOTION_STORAGE_KEY) === 'paused') {
        preference.current = 'paused'
      }
    } catch {
      // The control still works when storage is unavailable.
    }

    const systemPreference = window.matchMedia(REDUCED_MOTION_QUERY)
    function sync() {
      const paused = systemPreference.matches || preference.current === 'paused'
      setIsReduced(systemPreference.matches)
      setIsPaused(paused)
      document.documentElement.dataset.motion = paused ? 'paused' : 'running'
    }

    sync()
    systemPreference.addEventListener('change', sync)
    return () => systemPreference.removeEventListener('change', sync)
  }, [])

  function toggle() {
    if (isReduced || window.matchMedia(REDUCED_MOTION_QUERY).matches) return
    const next: MotionPreference =
      preference.current === 'paused' ? 'running' : 'paused'
    preference.current = next
    setIsPaused(next === 'paused')
    document.documentElement.dataset.motion = next
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, next)
    } catch {
      // Persistence is optional; the current page still responds immediately.
    }
  }

  const label = isReduced
    ? 'Motion reduced'
    : isPaused
      ? 'Resume motion'
      : 'Pause motion'

  return (
    <button
      type="button"
      className="motion-control"
      disabled={isReduced}
      onClick={toggle}
      aria-label={label}
      title={isReduced ? 'Motion reduced by your system preference' : label}
      data-motion-state={isPaused ? 'paused' : 'running'}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        {isPaused ? (
          <path
            d="m9 5 10 7-10 7V5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M8 5v14M16 5v14"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  )
}

export function MotionPaper({ children }: { children: ReactNode }) {
  const paper = useRef<HTMLDivElement>(null)

  function reset() {
    paper.current?.style.removeProperty('--paper-x')
    paper.current?.style.removeProperty('--paper-y')
  }

  function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return
    if (
      document.documentElement.dataset.motion === 'paused' ||
      window.matchMedia(REDUCED_MOTION_QUERY).matches
    ) {
      reset()
      return
    }

    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const across = (event.clientX - bounds.left) / bounds.width - 0.5
    const down = (event.clientY - bounds.top) / bounds.height - 0.5
    paper.current?.style.setProperty('--paper-x', tiltAngle(-down))
    paper.current?.style.setProperty('--paper-y', tiltAngle(across))
  }

  return (
    <div
      ref={paper}
      className="paper-interaction"
      onPointerMove={followPointer}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onBlur={reset}
    >
      {children}
    </div>
  )
}
