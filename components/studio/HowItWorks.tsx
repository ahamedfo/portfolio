'use client'

import { useRef } from 'react'
import { asset } from '@/lib/paths'

export default function HowItWorks() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  function close() {
    dialogRef.current?.close()
  }

  function restoreFocus() {
    videoRef.current?.pause()
    triggerRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <button
        className="how-it-works"
        type="button"
        ref={triggerRef}
        onClick={() => dialogRef.current?.showModal()}
        aria-haspopup="dialog"
      >
        <svg className="mini-tv" viewBox="0 0 64 54" fill="none" aria-hidden="true">
          <path d="m24 4 8 7 9-8M13 47v4m38-4v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <rect x="5" y="12" width="54" height="35" rx="7" stroke="currentColor" strokeWidth="2" />
          <rect x="10" y="17" width="36" height="25" rx="4" fill="currentColor" fillOpacity=".08" stroke="currentColor" />
          <path d="m25 23 9 6-9 6V23Z" fill="currentColor" />
          <circle cx="52" cy="23" r="2" fill="currentColor" />
          <path d="M50 32h4m-4 4h4" stroke="currentColor" strokeLinecap="round" />
        </svg>
        <span>
          <span className="how-it-works-label">How this works</span>
          <span className="how-it-works-meta">A 32-second look around <span aria-hidden="true">↗</span></span>
        </span>
      </button>
      <dialog
        className="studio-film"
        ref={dialogRef}
        aria-labelledby="studio-film-title"
        onClose={restoreFocus}
        onClick={event => { if (event.target === event.currentTarget) close() }}
      >
        <div className="studio-film-shell">
          <div className="studio-film-header">
            <div>
              <p className="studio-eyebrow">A little tour / 00:32</p>
              <h2 id="studio-film-title">An open notebook, as I go.</h2>
            </div>
            <button type="button" className="film-close" onClick={close} aria-label="Close the studio tour">×</button>
          </div>
          <video
            ref={videoRef}
            className="studio-film-video"
            controls
            playsInline
            preload="metadata"
            poster={asset('/media/how-this-works-poster.jpg')}
            aria-label="A captioned tour of Ahamed's studio"
          >
            <source src={asset('/media/how-this-works.mp4')} type="video/mp4" />
            <track kind="captions" src={asset('/media/how-this-works.vtt')} srcLang="en" label="English" />
            Your browser cannot play the tour. The transcript is below.
          </video>
          <p className="studio-film-caption">A quiet, captioned tour. Sound is not needed.</p>
          <details className="film-transcript">
            <summary>Read the tour</summary>
            <p>Click the thought above my head to go down to “On my mind today” and read the latest dated note. It is something I am building, learning, or working through.</p>
            <p>A note can include a photo from that same moment. The notebook keeps each real date, and the random-day button becomes a way to revisit them as the notebook grows. Right now, it starts with one day.</p>
            <p>Next, I want to turn a daily photo and check-in sent to Instinct into a useful highlight here. That connection is planned; it is not publishing to this site yet.</p>
          </details>
        </div>
      </dialog>
    </>
  )
}
