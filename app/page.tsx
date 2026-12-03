import Link from 'next/link'
import { profile } from '@/content/profile'
import { latestHighlight } from '@/lib/daily'
import DailyNote from '@/components/studio/DailyNote'
import Workbench from '@/components/studio/Workbench'
import { NewYorkClock } from '@/components/studio/StudioControls'
import { Arrow, Asterisk } from '@/components/studio/Icons'

export default function Home() {
  return (
    <div className="studio-home">
      <section className="studio-hero" aria-labelledby="intro-title">
        <div className="hero-topline">
          <span className="studio-eyebrow">A small corner of the internet</span>
          <NewYorkClock />
        </div>
        <div className="hero-grid">
          <div>
            <h1 id="intro-title">
              Ahamed
              <br />
              Fofana<span className="name-dot">.</span>
            </h1>
            <p className="hero-role">
              AI builder. Security researcher. Always a student.
            </p>
          </div>
          <div className="hero-aside">
            <span className="margin-number" aria-hidden="true">
              AF / NYC
            </span>
            <div className="orbit-sketch" aria-hidden="true">
              <svg viewBox="0 0 170 150" fill="none">
                <ellipse
                  cx="85"
                  cy="75"
                  rx="70"
                  ry="29"
                  transform="rotate(-35 85 75)"
                />
                <ellipse
                  cx="85"
                  cy="75"
                  rx="70"
                  ry="29"
                  transform="rotate(35 85 75)"
                />
                <circle cx="85" cy="75" r="5" />
                <circle cx="143" cy="34" r="4" className="orbit-point" />
              </svg>
            </div>
            <p>
              Somewhere between
              <br />
              <span>“what if?”</span> and
              <br />
              <span>“it works.”</span>
            </p>
          </div>
        </div>
        <p className="hero-intro">
          I build AI agents with teams at{' '}
          <Link href="/experience#ibm">IBM</Link>, study how to make them safer
          at <Link href="/research/nsoc-supply-chain">NYU</Link>, and share the
          things I figure out along the way.
        </p>
        <div className="hero-links">
          <a href={`mailto:${profile.email}`}>
            Say hello <Arrow diagonal />
          </a>
          <a href={profile.github}>
            GitHub <Arrow diagonal />
          </a>
          <a href={profile.linkedin}>
            LinkedIn <Arrow diagonal />
          </a>
          <Link href="/experience">
            The longer story <Arrow />
          </Link>
        </div>
      </section>
      <section
        className="highlight-section"
        aria-label="Latest daily highlight"
      >
        <div className="section-heading note-section-heading">
          <p className="section-index">01 / One thing worth sharing</p>
          <span className="handwritten">the interesting bit, kept</span>
        </div>
        {latestHighlight ? (
          <DailyNote entry={latestHighlight} />
        ) : (
          <p className="empty-notes">
            Nothing to pin up yet. Back at the workbench.
          </p>
        )}
      </section>
      <Workbench />
      <section className="studio-about" aria-labelledby="about-title">
        <p className="section-index">03 / A little more context</p>
        <div className="about-grid">
          <h2 id="about-title">
            I like making
            <br />
            things <em>make sense.</em>
          </h2>
          <div>
            <p>
              Sometimes that means getting a group of agents to do useful work.
              Sometimes it means finding the check that catches a mistake. And
              sometimes it means making a video that helps someone get started.
            </p>
            <p>
              Before IBM, I worked in security at SentinelOne and built
              healthcare software at CVS Health. That mix still shapes the
              questions I ask.
            </p>
            <div className="about-links">
              <Link href="/experience">
                Experience & background <Arrow />
              </Link>
              <Link href="/journey">
                Take the scenic route <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="studio-invitation">
        <Asterisk className="invitation-star" />
        <div>
          <p>Working on something interesting?</p>
          <a href={`mailto:${profile.email}`}>
            Let's compare notes. <Arrow diagonal />
          </a>
        </div>
        <span className="invitation-meta">
          NEW YORK, NY
          <br />
          OPEN TO A GOOD CONVERSATION
        </span>
      </section>
    </div>
  )
}
