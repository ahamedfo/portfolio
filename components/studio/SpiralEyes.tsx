import { useId } from 'react'

// One open curl stays legible at the character's actual display size.
const spiral = Array.from({ length: 90 }, (_, index) => {
  const progress = index / 89
  const radius = 0.04 + progress * 0.84
  const angle = progress * Math.PI * 2.5
  return `${(Math.cos(angle) * radius).toFixed(3)},${(Math.sin(angle) * radius).toFixed(3)}`
}).join(' ')

// Traced inside frame 12's eyelids, rather than laid over them as circles.
const eyes = [
  {
    x: 333, y: 240, rx: 13, ry: 15, reverse: false,
    contour: 'M322 229 L326 225 L334 224 L340 227 L344 232 L346 239 L345 248 L340 253 L334 256 L326 255 L320 250 L318 244 L319 236 Z',
  },
  {
    x: 409, y: 248, rx: 18, ry: 17, reverse: true,
    contour: 'M390 239 L394 232 L401 230 L409 232 L417 235 L424 242 L429 251 L429 257 L422 262 L413 266 L402 265 L394 261 L389 255 L388 247 Z',
  },
]

export default function SpiralEyes() {
  const id = useId()

  return (
    <svg className="spiral-eyes" viewBox="0 0 626 626" fill="none" aria-hidden="true">
      <defs>
        {eyes.map((eye, index) => (
          <clipPath id={`${id}-${index}`} key={index}>
            <path d={eye.contour} />
          </clipPath>
        ))}
      </defs>
      {eyes.map((eye, index) => (
        <g clipPath={`url(#${id}-${index})`} key={index}>
          <path d={eye.contour} fill="#faf9f3" />
          <g transform={`translate(${eye.x} ${eye.y}) scale(${eye.rx} ${eye.ry})`}>
            <g className={`spiral-eye-spin${eye.reverse ? ' spiral-eye-spin-reverse' : ''}`}>
              <polyline points={spiral} stroke="#29201e" strokeWidth="0.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  )
}
