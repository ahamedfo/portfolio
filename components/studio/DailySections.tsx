'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import DailyNote from './DailyNote'
import NoteFreshness from './NoteFreshness'
import TodayPanel from './TodayPanel'
import { useDailyFeed } from './DailyFeed'
import { Arrow } from './Icons'

export function NotebookDateLink() {
  const { latest } = useDailyFeed()
  return (
    <a className="studio-eyebrow notebook-date-link" href="#daily-highlight">
      Notebook <span aria-hidden="true">/</span>{' '}
      {latest ? <NoteFreshness date={latest.date} variant="short" /> : 'As I go'}{' '}
      <span aria-hidden="true">↓</span>
    </a>
  )
}

export function LatestThoughtPanel() {
  const { latest, entries } = useDailyFeed()
  return latest ? <TodayPanel entry={latest} entries={entries} /> : null
}

export function DailyHighlight() {
  const { latest } = useDailyFeed()
  return (
    <section className="highlight-section" aria-label="Latest daily highlight" id="daily-highlight">
      <div className="section-heading note-section-heading">
        <div>
          <p className="section-index">01 / What I'm thinking through</p>
          <h2 className="daily-section-title">
            {latest ? <NoteFreshness date={latest.date} variant="heading" /> : 'From the notebook'}
          </h2>
        </div>
        <Link href="/notes">All notes <Arrow /></Link>
      </div>
      {latest ? <DailyNote key={latest.id} entry={latest} /> : (
        <p className="empty-notes">Nothing to pin up yet. Back at the workbench.</p>
      )}
    </section>
  )
}

export function NotebookEntries() {
  const { entries } = useDailyFeed()
  const handledFragment = useRef('')

  useEffect(() => {
    // A direct link may target a published note absent from the static HTML.
    const id = window.location.hash.slice(1)
    if (!id || id === handledFragment.current || !entries.some(note => note.id === id)) return
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
      handledFragment.current = id
    }
  }, [entries])

  return <div className="notebook-entries">{entries.map(note => <DailyNote key={note.id} entry={note} compact />)}</div>
}
