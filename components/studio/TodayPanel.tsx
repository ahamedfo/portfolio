'use client'

import { useState } from 'react'
import Link from 'next/link'
import DeskCompanion from './DeskCompanion'
import NotePhoto from './NotePhoto'
import type { DailyEntry } from '@/lib/daily'
import NoteFreshness from './NoteFreshness'
import { MotionControl } from './StudioMotion'
import { Arrow } from './Icons'

export default function TodayPanel({
  entry,
  entries,
}: {
  entry: DailyEntry
  entries: DailyEntry[]
}) {
  const [turns, setTurns] = useState(0)
  const [pickedId, setPickedId] = useState(entry.id)
  const hasSpun = turns > 0
  const byDay = new Map<string, DailyEntry>()
  for (const note of entries) {
    if (!byDay.has(note.date) || note.featured) byDay.set(note.date, note)
  }
  const days = [...byDay.values()]
  const picked = days.find((note) => note.id === pickedId) ?? entry
  function spin() {
    const alternatives = days.filter((note) => note.id !== picked.id)
    const choices = alternatives.length ? alternatives : days
    const next = choices[Math.floor(Math.random() * choices.length)] ?? entry
    setPickedId(next.id)
    setTurns((value) => value + 1)
  }

  return (
    <aside className="today-panel" aria-label="The latest thought on my desk">
      <div className="today-panel-top">
        <NoteFreshness date={entry.date} />
        <span className="today-edition">Latest update</span>
      </div>
      <div className="today-panel-middle">
        <div className="today-panel-play">
          <DeskCompanion />
          <button
            type="button"
            className="idea-wheel"
            aria-label="Pick a random day from my notebook"
            title="Spin the notebook"
            onClick={spin}
          >
            <svg viewBox="0 0 160 140" fill="none" aria-hidden="true">
              <g className="wheel-ring">
                <circle
                  cx="80"
                  cy="70"
                  r="57"
                  stroke="currentColor"
                  strokeOpacity=".3"
                  strokeDasharray="1 8"
                  strokeLinecap="round"
                />
              </g>
              <ellipse
                cx="80"
                cy="70"
                rx="62"
                ry="27"
                transform="rotate(-28 80 70)"
                stroke="currentColor"
                strokeOpacity=".28"
              />
              <ellipse
                cx="80"
                cy="70"
                rx="62"
                ry="27"
                transform="rotate(28 80 70)"
                stroke="currentColor"
                strokeOpacity=".28"
              />
              <g className="wheel-satellite">
                <circle cx="133" cy="41" r="3" fill="#d8b477" />
              </g>
              <g
                className="wheel-core"
                style={{ transform: `rotate(${turns * 180}deg)` }}
              >
                <path
                  d="M80 42v56M55.75 56l48.5 28m-48.5 0 48.5-28"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <circle cx="80" cy="70" r="12" className="wheel-face" />
                <circle cx="76" cy="68" r="1.4" fill="currentColor" />
                <circle cx="84" cy="68" r="1.4" fill="currentColor" />
                <path
                  d="M76 74q4 3 8 0"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            </svg>
            <span className="wheel-hint">
              {hasSpun ? 'one day, one thought' : 'spin the notebook'}
            </span>
          </button>
        </div>
        <Link
          href={hasSpun ? `/notes#${picked.id}` : '#daily-highlight'}
          className="today-thread"
        >
          <span className="today-thread-label">
            {hasSpun ? (
              <>
                From <NoteFreshness date={picked.date} variant="short" />
              </>
            ) : (
              'The latest thread'
            )}
          </span>
          <span className="today-thread-title">{picked.title}</span>
          {hasSpun && (
            <span className="random-note-preview">{picked.summary}</span>
          )}
          {hasSpun && picked.image && (
            <NotePhoto image={picked.image} compact />
          )}
          <span className="today-thread-action">
            {hasSpun ? 'Read this thought' : 'Follow the thought'} <Arrow />
          </span>
        </Link>
      </div>
      <div className="today-panel-bottom">
        <span>
          {days.length} {days.length === 1 ? 'day' : 'days'} in the notebook.
        </span>
        <MotionControl />
      </div>
    </aside>
  )
}
