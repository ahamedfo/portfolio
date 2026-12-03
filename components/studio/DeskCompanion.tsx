'use client'

import { asset } from '@/lib/paths'
import SpiralEyes from './SpiralEyes'

export type CompanionPhase = 'work' | 'thinking' | 'idea' | 'curious' | 'picking'

export default function DeskCompanion({
  frame,
  phase,
  animated,
  onReplay,
}: {
  frame: number
  phase: CompanionPhase
  animated: boolean
  onReplay: () => void
}) {
  const column = frame % 4
  const row = Math.floor(frame / 4)

  return (
    <div className="desk-companion" data-pose={phase} data-frame={frame}>
      <button
        type="button"
        className="companion-stage"
        aria-label="Replay the work-to-idea animation"
        title={phase === 'picking' ? 'Picking a thought' : animated ? 'One more little idea' : 'Motion is paused'}
        disabled={!animated || phase === 'picking'}
        onClick={onReplay}
      >
        <span
          className="companion-sprite"
          aria-hidden="true"
          style={{
            backgroundImage: `url("${asset('/ahamed-work-think.png')}")`,
            backgroundSize: '400% 400%',
            backgroundPosition: `${column * 100 / 3}% ${row * 100 / 3}%`,
          }}
        />
        {phase === 'picking' && <SpiralEyes />}
      </button>
    </div>
  )
}
