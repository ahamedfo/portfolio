import Link from 'next/link'
import { kindLabels, noteDate, type DailyEntry } from '@/lib/daily'
import { Arrow, Asterisk } from './Icons'

const stageCaptions = {
  prototype: 'An early build, still being tested.',
  pilot: 'A pilot, being tested in practice.',
  production: 'Running in production.',
  released: 'Released and out in the world.',
}

const noteCaptions = {
  build: 'An idea I want to build on.',
  research: 'A research question I am exploring.',
  learn: 'A question I want to test.',
  publish: 'Something I wanted to share.',
}

export default function DailyNote({
  entry,
  compact = false,
}: {
  entry: DailyEntry
  compact?: boolean
}) {
  return (
    <article
      className={`daily-note ${compact ? 'daily-note-compact' : ''}`}
      id={entry.id}
    >
      <div className="note-meta">
        <span className="note-kicker">A note from the workbench</span>
        <time dateTime={entry.date}>{noteDate(entry.date)}</time>
      </div>
      <div className="note-body">
        <Asterisk className="note-star" />
        <div>
          <p className="note-category">
            {kindLabels[entry.kind]}
            {entry.tags[0] && <><span aria-hidden="true">/</span> {entry.tags[0]}</>}
          </p>
          <h2>{entry.title}</h2>
          <p className="note-summary">{entry.summary}</p>
          <details className="note-details">
            <summary>
              Open the note{' '}
              <span className="note-plus" aria-hidden="true">
                +
              </span>
            </summary>
            <div className="note-expanded">
              <p>{entry.detail}</p>
              {entry.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label} <Arrow diagonal />
                </a>
              ))}
            </div>
          </details>
        </div>
      </div>
      {!compact && (
        <div className="note-bottom">
          <span>
            {entry.stage === 'note'
              ? noteCaptions[entry.kind]
              : stageCaptions[entry.stage]}
          </span>
          <Link href="/notes">
            The notebook <Arrow />
          </Link>
        </div>
      )}
    </article>
  )
}
