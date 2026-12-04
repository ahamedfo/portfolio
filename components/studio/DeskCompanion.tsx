'use client'

import { asset } from '@/lib/paths'
import { type RefObject } from 'react'

export type CompanionPhase = 'work' | 'thinking' | 'idea' | 'curious' | 'picking'
export const COMPANION_ASSETS = {
  work: '/ahamed-work-think-v2.png',
  pick: '/ahamed-random-pick.png',
} as const
export type CompanionClip = keyof typeof COMPANION_ASSETS

export default function DeskCompanion({
  frame,
  clip,
  phase,
  animated,
  onReplay,
  stageRef,
}: {
  frame: number
  clip: CompanionClip
  phase: CompanionPhase
  animated: boolean
  onReplay: () => void
  stageRef: RefObject<HTMLButtonElement | null>
}) {
  const column = frame % 4
  const row = Math.floor(frame / 4)

  return (
    <div className="desk-companion" data-pose={phase} data-frame={frame} data-clip={clip}>
      <button
        ref={stageRef}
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
            backgroundImage: `url("${asset(COMPANION_ASSETS[clip])}")`,
            backgroundSize: '400% 400%',
            backgroundPosition: `${column * 100 / 3}% ${row * 100 / 3}%`,
          }}
        />
      </button>
    </div>
  )
}
