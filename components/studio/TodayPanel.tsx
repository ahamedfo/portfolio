'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import DeskCompanion from './DeskCompanion'
import NotePhoto from './NotePhoto'
import { noteDate, type DailyEntry } from '@/lib/daily'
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
  const [pickedId, setPickedId] = useState(entry.id)
  const [isOpen, setIsOpen] = useState(false)
  const [isRandomPick, setIsRandomPick] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const bubble = useRef<HTMLButtonElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const headingId = useId()
  const byDay = new Map<string, DailyEntry>()

  for (const note of entries) {
    if (!byDay.has(note.date) || note.featured) byDay.set(note.date, note)
  }
  const days = [...byDay.values()]
  const picked = days.find((note) => note.id === pickedId) ?? entry

  function closeThought() {
    setIsOpen(false)
    bubble.current?.focus()
  }

  function focusPreview() {
    preview.current?.focus({ preventScroll: true })
    if (window.matchMedia('(max-width: 560px)').matches) {
      preview.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }

  useEffect(() => {
    if (!isOpen) return
    focusPreview()
  }, [isOpen, pickedId, isRandomPick])

  function showToday() {
    if (isOpen && !isRandomPick) {
      closeThought()
      return
    }
    setPickedId(entry.id)
    setIsRandomPick(false)
    setIsOpen(true)
    setAnnouncement(`Opened ${noteDate(entry.date)}: ${entry.title}`)
  }

  function pickRandomDay() {
    const alternatives = days.filter((note) => note.id !== picked.id)
    const choices = alternatives.length ? alternatives : days
    const next = choices[Math.floor(Math.random() * choices.length)] ?? entry
    setPickedId(next.id)
    setIsRandomPick(true)
    setIsOpen(true)
    if (isOpen) focusPreview()
    setAnnouncement(`Picked ${noteDate(next.date)}: ${next.title}`)
  }

  return (
    <aside
      className="today-panel today-panel-thought"
      aria-label="The latest thought on my desk"
      onKeyDown={(event) => {
        if (!isOpen || event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        closeThought()
      }}
    >
      <div className="today-panel-top">
        <NoteFreshness date={entry.date} />
        <span className="today-edition">A window into my notebook</span>
      </div>
      <div className="thought-scene">
        <button
          ref={bubble}
          type="button"
          className="thought-bubble"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={isOpen && !isRandomPick ? 'Close the latest thought' : "Open the latest thought in Ahamed's notebook"}
          onClick={showToday}
        >
          <span className="thought-bubble-label"><NoteFreshness date={entry.date} variant="heading" /></span>
          <span className="thought-bubble-title">{entry.title}</span>
          <span className="thought-bubble-prompt">{isOpen && !isRandomPick ? 'Close thought' : 'Click me'} <Arrow diagonal /></span>
          <span className="thought-trail" aria-hidden="true"><i /><i /><i /></span>
        </button>
        <DeskCompanion />
      </div>

      {isOpen && (
        <div
          ref={preview}
          className="thought-preview"
          id={panelId}
          role="region"
          aria-labelledby={headingId}
          tabIndex={-1}
        >
          <div className="thought-preview-top">
            <NoteFreshness date={picked.date} />
            <button type="button" className="thought-preview-close" aria-label="Close the thought" onClick={closeThought}>
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
          </div>
          <p className="thought-preview-kicker">{isRandomPick ? 'A day from the notebook' : 'The thought behind the bubble'}</p>
          <h3 className="thought-preview-title" id={headingId}>{picked.title}</h3>
          <p className="thought-preview-summary">{picked.summary}</p>
          {picked.image && <NotePhoto image={picked.image} compact />}
          <p className="thought-preview-detail">{picked.detail}</p>
          <Link href={`/notes#${picked.id}`} className="thought-preview-link">Keep reading in the notebook <Arrow /></Link>
        </div>
      )}

      <button
        type="button"
        className="notebook-random"
        aria-controls={panelId}
        onClick={pickRandomDay}
      >
        <svg className="notebook-random-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c2 0 3-2 4-4m2-2c1-2 2-4 4-4h3m-3-3 3 3-3 3m0 4 3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span>Pick a random day's thought</span>
        <Arrow />
      </button>
      <div className="today-panel-bottom">
        <span>{days.length} {days.length === 1 ? 'day' : 'days'} in the notebook.</span>
        <MotionControl />
      </div>
      <p className="sr-only" role="status">{announcement}</p>
    </aside>
  )
}
