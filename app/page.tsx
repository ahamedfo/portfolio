import Link from 'next/link'
import { profile } from '@/content/profile'
import Workbench from '@/components/studio/Workbench'
import { DailyHighlight, LatestThoughtPanel, NotebookDateLink } from '@/components/studio/DailySections'
import InkLink from '@/components/studio/InkLink'
import HowItWorks from '@/components/studio/HowItWorks'
import { NewYorkClock } from '@/components/studio/StudioControls'
import { Arrow, Asterisk } from '@/components/studio/Icons'

export default function Home() {
  return (
    <div className="studio-home">
      <section className="studio-hero" aria-labelledby="intro-title">
        <div className="hero-topline">
          <NotebookDateLink />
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
            <p className="hero-intro">
              I build AI agents with teams at{' '}
              <InkLink href="/experience#ibm">IBM</InkLink>, study how to make them
              safer at <InkLink href="/research/nsoc-supply-chain" sweep>NYU</InkLink>, and
              share the things I figure out along the way.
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
              <a href={profile.youtube}>YouTube</a>
              <Link href="/experience">
                The longer story <Arrow />
              </Link>
            </div>
            <HowItWorks />
          </div>
          <LatestThoughtPanel />
        </div>
      </section>
      <DailyHighlight />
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
