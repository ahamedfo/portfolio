import { useId } from 'react'

const spiral = Array.from({ length: 80 }, (_, index) => {
  const progress = index / 79
  const radius = 0.8 + progress * 12.5
  const angle = progress * Math.PI * 4.25
  return `${(Math.cos(angle) * radius).toFixed(2)},${(Math.sin(angle) * radius).toFixed(2)}`
}).join(' ')

export default function SpiralEyes() {
  const id = useId()
  const eyes = [
    { x: 334, y: 239, rx: 17, ry: 19, reverse: false },
    { x: 409, y: 249, rx: 24, ry: 20, reverse: true },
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
          <ellipse cx={eye.x} cy={eye.y} rx={eye.rx} ry={eye.ry} fill="#fff9ef" />
          <g transform={`translate(${eye.x} ${eye.y})`}>
            <g className={`spiral-eye-spin${eye.reverse ? ' spiral-eye-spin-reverse' : ''}`}>
              <polyline points={spiral} stroke="#34251f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  )
}
