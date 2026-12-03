import Link from 'next/link'
import { kindLabels, type DailyEntry } from '@/lib/daily'
import { Arrow, Asterisk } from './Icons'
import NoteFreshness from './NoteFreshness'
import { MotionPaper } from './StudioMotion'
import NotePhoto from './NotePhoto'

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
  const Heading = compact ? 'h2' : 'h3'
  return (
    <MotionPaper>
      <article
        className={`daily-note ${compact ? 'daily-note-compact' : ''}`}
        id={entry.id}
      >
        <div className="note-meta">
          <span className="note-kicker">A thought worth keeping</span>
          <NoteFreshness date={entry.date} />
        </div>
        <div className="note-body">
          <Asterisk className="note-star" />
          <div>
            <p className="note-category">
              {kindLabels[entry.kind]}
              {entry.tags[0] && (
                <>
                  <span aria-hidden="true">/</span> {entry.tags[0]}
                </>
              )}
            </p>
            <Heading>{entry.title}</Heading>
            <p className="note-summary">{entry.summary}</p>
            {entry.image && <NotePhoto image={entry.image} />}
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
    </MotionPaper>
  )
}
