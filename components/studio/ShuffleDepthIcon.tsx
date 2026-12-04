'use client'

import { useEffect, useId, useRef, useState } from 'react'

type Point = { x: number; y: number; z: number }
type Segment = { from: Point; to: Point; depth: number }

const SIZE = 28
const SEGMENTS = 36
const TURN_MS = 850
const paths = [
  'M3 7h3c6 0 6 14 13 14h5m-4-4 4 4-4 4',
  'M3 21h3c6 0 6-14 13-14h5m-4-4 4 4-4 4',
]

function helixPoint(t: number, phase: number): Point {
  const angle = -Math.PI / 2 + Math.PI * t + phase
  const x = -10 + 20 * t
  const y = 6 * Math.sin(angle)
  const z = 6 * Math.cos(angle)
  // A fixed oblique camera lets depth move sideways as well as vertically.
  const cameraX = x * Math.cos(-0.36) + z * Math.sin(-0.36)
  const cameraZ = -x * Math.sin(-0.36) + z * Math.cos(-0.36)
  const scale = 75 / (75 - cameraZ)
  return {
    x: SIZE / 2 + (cameraX * Math.cos(-0.12) - y * Math.sin(-0.12)) * scale,
    y: SIZE / 2 + (cameraX * Math.sin(-0.12) + y * Math.cos(-0.12)) * scale,
    z: cameraZ,
  }
}

function drawHelix(context: CanvasRenderingContext2D, phase: number) {
  const segments: Segment[] = []
  for (let strand = 0; strand < 2; strand += 1) {
    const points = Array.from({ length: SEGMENTS + 1 }, (_, index) => helixPoint(index / SEGMENTS, phase + strand * Math.PI))
    for (let index = 1; index < points.length; index += 1) {
      const from = points[index - 1]
      const to = points[index]
      segments.push({ from, to, depth: (from.z + to.z) / 2 })
    }
    const tip = points[SEGMENTS]
    const previous = points[SEGMENTS - 3]
    const direction = Math.atan2(tip.y - previous.y, tip.x - previous.x)
    for (const side of [-1, 1]) {
      const wing = {
        x: tip.x - 3.6 * Math.cos(direction) + side * 2.7 * Math.sin(direction),
        y: tip.y - 3.6 * Math.sin(direction) - side * 2.7 * Math.cos(direction),
        z: tip.z,
      }
      segments.push({ from: wing, to: tip, depth: tip.z })
    }
  }

  context.clearRect(0, 0, SIZE, SIZE)
  // Paint the far tube first. Each tube keeps a round cross-section, so it
  // never disappears edge-on like a rotating SVG card.
  segments.sort((a, b) => a.depth - b.depth)
  context.lineCap = 'round'
  for (const segment of segments) {
    const light = Math.max(0, Math.min(1, (segment.depth + 10) / 20))
    const width = 2.2 + light * 0.8
    context.beginPath()
    context.moveTo(segment.from.x, segment.from.y + 0.45)
    context.lineTo(segment.to.x, segment.to.y + 0.45)
    context.lineWidth = width + 1
    context.strokeStyle = `rgb(${Math.round(104 + light * 32)} 48 34)`
    context.stroke()

    context.beginPath()
    context.moveTo(segment.from.x, segment.from.y)
    context.lineTo(segment.to.x, segment.to.y)
    context.lineWidth = width
    context.strokeStyle = `rgb(${Math.round(174 + light * 74)} ${Math.round(78 + light * 85)} ${Math.round(53 + light * 76)})`
    context.stroke()

    context.beginPath()
    context.moveTo(segment.from.x - 0.15, segment.from.y - 0.35)
    context.lineTo(segment.to.x - 0.15, segment.to.y - 0.35)
    context.lineWidth = 0.65
    context.strokeStyle = `rgb(255 210 170 / ${0.12 + light * 0.42})`
    context.stroke()
  }
}

/** Solid, depth-sorted arrow tubes weave around a shared axis on hover. */
export default function ShuffleDepthIcon({ active = false }: { active?: boolean }) {
  const id = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    setRunning(false)
    if (!active) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame: number | undefined
    let startedAt = 0
    const ratio = Math.min(window.devicePixelRatio || 1, 3)
    canvas.width = SIZE * ratio
    canvas.height = SIZE * ratio
    context.setTransform(ratio, 0, 0, ratio, 0, 0)

    const allowed = () => !preference.matches &&
      document.documentElement.dataset.motion !== 'paused' &&
      document.visibilityState === 'visible'

    function stop() {
      window.cancelAnimationFrame(frame ?? 0)
      frame = undefined
      setRunning(false)
    }

    const animate = (time: number) => {
      if (!allowed()) {
        stop()
        return
      }
      drawHelix(context, (time - startedAt) / TURN_MS * Math.PI * 2)
      frame = window.requestAnimationFrame(animate)
    }

    const sync = () => {
      if (!allowed()) {
        stop()
      } else if (frame === undefined) {
        drawHelix(context, 0)
        startedAt = window.performance.now()
        setRunning(true)
        frame = window.requestAnimationFrame(animate)
      }
    }

    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    preference.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      window.cancelAnimationFrame(frame ?? 0)
      observer.disconnect()
      preference.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [active])

  return (
    <span className="shuffle-depth-icon" data-running={active && running} aria-hidden="true">
      <span className="shuffle-depth-shadow" />
      <svg className="shuffle-depth-still" viewBox="0 0 28 28" fill="none">
        <defs>
          <linearGradient id={id} x1="4" y1="4" x2="22" y2="24" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffbe9e" />
            <stop offset="0.42" stopColor="#ef8a72" />
            <stop offset="1" stopColor="#ba4e37" />
          </linearGradient>
        </defs>
        {paths.map(path => (
          <g key={path}>
            <path d={path} stroke="#753a2d" strokeWidth="3" transform="translate(0 1.2)" />
            <path d={path} stroke={`url(#${id})`} strokeWidth="2.3" />
          </g>
        ))}
      </svg>
      <canvas className="shuffle-depth-canvas" ref={canvasRef} width={SIZE} height={SIZE} />
    </span>
  )
}
