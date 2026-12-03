import { useId } from 'react'

const spiral = Array.from({ length: 80 }, (_, index) => {
  const progress = index / 79
  const radius = 0.6 + progress * 9.2
  const angle = progress * Math.PI * 4.25
  return `${(Math.cos(angle) * radius).toFixed(2)},${(Math.sin(angle) * radius).toFixed(2)}`
}).join(' ')

export default function SpiralEyes() {
  const id = useId()
  // Pupil coordinates in frame 12, inset from the original white and eyelids.
  const eyes = [
    { x: 332, y: 238, rx: 11, ry: 14, pupil: '#161212', reverse: false },
    { x: 398, y: 243, rx: 12, ry: 15, pupil: '#0d0707', reverse: true },
  ]

  return (
    <svg className="spiral-eyes" viewBox="0 0 626 626" fill="none" aria-hidden="true">
      <defs>
        {eyes.map((eye, index) => (
          <clipPath id={`${id}-${index}`} key={index}>
            <ellipse cx={eye.x} cy={eye.y} rx={eye.rx} ry={eye.ry} />
          </clipPath>
        ))}
      </defs>
      {eyes.map((eye, index) => (
        <g clipPath={`url(#${id}-${index})`} key={index}>
          <ellipse cx={eye.x} cy={eye.y} rx={eye.rx} ry={eye.ry} fill={eye.pupil} />
          <g transform={`translate(${eye.x} ${eye.y})`}>
            <g className={`spiral-eye-spin${eye.reverse ? ' spiral-eye-spin-reverse' : ''}`}>
              <polyline points={spiral} stroke="#fcf7f1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  )
}
