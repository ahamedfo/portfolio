'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Arrow } from './Icons'

const projects = [
  {
    id: 'build',
    tab: 'Building',
    number: '01',
    label: 'LOCAL AI / PROTOTYPE',
    name: 'MEDPASS',
    line: 'A second look before the wrong medication reaches a patient.',
    description:
      'Co-built a local medication-verification prototype with Qwen3-VL and NVIDIA Nemotron. Vision, read-only data access, and a pharmacist in the loop.',
    detail: '3rd of 40 teams · NVIDIA × Dell hackathon',
    link: 'https://ahamedfof.github.io/medpass/video.html',
    action: 'Watch the demo',
  },
  {
    id: 'research',
    tab: 'Research',
    number: '02',
    label: 'MULTI-AGENT SYSTEMS / RESEARCH',
    name: 'Smaller models. Same team?',
    line: 'What changes when you compress the models inside an agent system?',
    description:
      'I benchmarked four agent architectures across 87 configurations on the same 1,000 questions. The architecture and the precision have to be considered together.',
    detail: 'Queen Mary University of London · Manuscript drafted',
    link: '/research/quantization',
    action: 'Explore the study',
  },
  {
    id: 'security',
    tab: 'Security',
    number: '03',
    label: 'OPEN-SOURCE AI / NYU NSOC',
    name: 'Before the model runs.',
    line: 'The security questions start before the first prompt.',
    description:
      'Researching software supply-chain security in the Hugging Face ecosystem, including what happens when a model artifact is loaded. Building connections with the people maintaining it.',
    detail: 'NYU Software Supply Chain Security Operations Center',
    link: '/research/nsoc-supply-chain',
    action: 'What I am exploring',
  },
  {
    id: 'share',
    tab: 'Sharing',
    number: '04',
    label: 'CYBERSECURITY / YOUTUBE',
    name: 'Learn it. Explain it.',
    line: 'The things I wish someone had explained to me.',
    description:
      'I made a video about how I prepared for Security+ in 20 days. More than 36,000 views later, it is a reminder that sharing what you learn can help someone else get started.',
    detail: 'Security+ in 20 days · 36K+ views',
    link: 'https://www.youtube.com/watch?v=5SOZ20GybcU',
    action: 'Watch the video',
  },
] as const

function MedicationIllustration() {
  return (
    <svg
      viewBox="0 0 480 274"
      fill="none"
      className="bench-illustration"
      aria-label="MEDPASS checking a patient wristband and medication"
      role="img"
    >
      <defs>
        <pattern
          id="med-grid"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path d="M24 0H0V24" stroke="currentColor" strokeOpacity=".06" />
        </pattern>
      </defs>
      <path fill="url(#med-grid)" d="M0 0h480v274H0z" />
      <path
        d="M128 100h46q22 0 22 22v15m-68 60h46q22 0 22-22v-20m49-18h36"
        className="diagram-wire"
      />
      <rect
        x="35"
        y="66"
        width="110"
        height="66"
        rx="7"
        className="diagram-paper"
      />
      <text x="49" y="88" className="svg-micro">
        PATIENT
      </text>
      <path
        d="M50 100h4m5 0h2m5 0h6m5 0h2m5 0h7m5 0h2m5 0h5m5 0h2"
        stroke="currentColor"
        strokeWidth="13"
      />
      <rect
        x="35"
        y="162"
        width="110"
        height="63"
        rx="7"
        className="diagram-paper"
      />
      <text x="49" y="183" className="svg-micro">
        MEDICATION
      </text>
      <rect
        x="50"
        y="194"
        width="25"
        height="11"
        rx="5.5"
        className="diagram-pill"
      />
      <path d="M62 194v11" stroke="currentColor" strokeOpacity=".5" />
      <rect
        x="83"
        y="194"
        width="25"
        height="11"
        rx="5.5"
        stroke="currentColor"
        strokeOpacity=".4"
      />
      <rect
        x="176"
        y="113"
        width="80"
        height="58"
        rx="8"
        className="diagram-core"
      />
      <path
        d="m202 142 9 9 18-20"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="290"
        y="91"
        width="153"
        height="106"
        rx="8"
        className="diagram-paper"
      />
      <circle cx="308" cy="110" r="3" className="diagram-status" />
      <text x="319" y="114" className="svg-micro">
        VERIFY FIRST
      </text>
      <path d="M307 133h118m-118 14h82m-82 14h99" className="diagram-wire" />
      <rect
        x="306"
        y="174"
        width="120"
        height="8"
        rx="4"
        fill="currentColor"
        fillOpacity=".08"
      />
      <text x="37" y="250" className="svg-micro">
        LOCAL MODELS. HUMAN JUDGMENT.
      </text>
    </svg>
  )
}

function ResearchIllustration() {
  return (
    <svg
      viewBox="0 0 480 274"
      fill="none"
      className="bench-illustration"
      aria-label="Four agent architectures compared at different model precisions"
      role="img"
    >
      <text x="37" y="47" className="svg-micro">
        ONE QUESTION. FOUR ARCHITECTURES.
      </text>
      {[70, 154, 238, 322].map((x, i) => (
        <g key={x}>
          <rect
            x={x}
            y="83"
            width="58"
            height="58"
            rx="8"
            className={i === 0 ? 'diagram-core' : 'diagram-paper'}
          />
          <text x={x + 29} y="118" textAnchor="middle" className="svg-value">
            {i + 1}
          </text>
          <path d={`M${x + 29} 151v25`} className="diagram-wire" />
          <circle cx={x + 29} cy="192" r="11" className="diagram-paper" />
          <text x={x + 29} y="233" textAnchor="middle" className="svg-micro">
            {['SOLO', 'PLANNER', 'WORKERS', 'BOARD'][i]}
          </text>
        </g>
      ))}
      <path d="M99 67h252" className="diagram-wire" />
      <text
        x="402"
        y="121"
        className="svg-micro"
        transform="rotate(90 402 121)"
      >
        87 CONFIGS
      </text>
    </svg>
  )
}

function SecurityIllustration() {
  return (
    <svg
      viewBox="0 0 480 274"
      fill="none"
      className="bench-illustration"
      aria-label="A model artifact passing through an inspection boundary before loading"
      role="img"
    >
      <rect
        x="48"
        y="86"
        width="102"
        height="105"
        rx="7"
        className="diagram-paper"
      />
      <path
        d="m69 119 30-17 30 17v34l-30 17-30-17v-34Zm0 0 30 17 30-17m-30 17v34"
        className="diagram-wire"
      />
      <path d="M165 139h56m44 0h50" className="diagram-wire" />
      <path
        d="M242 55v165"
        stroke="currentColor"
        strokeOpacity=".4"
        strokeDasharray="4 6"
      />
      <circle cx="242" cy="139" r="25" className="diagram-core" />
      <path
        d="m231 139 8 8 15-17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="330"
        y="100"
        width="102"
        height="78"
        rx="8"
        className="diagram-paper"
      />
      <path
        d="m355 125-11 13 11 13m51-26 11 13-11 13m-20-31-10 37"
        className="diagram-wire"
      />
      <text x="49" y="227" className="svg-micro">
        ARTIFACT
      </text>
      <text x="207" y="243" className="svg-micro">
        INSPECT
      </text>
      <text x="342" y="227" className="svg-micro">
        EXECUTION
      </text>
    </svg>
  )
}

function VideoIllustration() {
  return (
    <svg
      viewBox="0 0 480 274"
      fill="none"
      className="bench-illustration"
      aria-label="A video player for Ahamed's Security+ tutorial"
      role="img"
    >
      <rect
        x="49"
        y="47"
        width="382"
        height="185"
        rx="9"
        className="diagram-paper"
      />
      <path d="M49 74h382" className="diagram-wire" />
      <circle cx="65" cy="61" r="2" fill="currentColor" fillOpacity=".4" />
      <circle cx="74" cy="61" r="2" fill="currentColor" fillOpacity=".4" />
      <circle cx="83" cy="61" r="2" fill="currentColor" fillOpacity=".4" />
      <text x="102" y="65" className="svg-micro">
        AHAMED / SECURITY+
      </text>
      <text x="79" y="128" className="svg-value">
        20 DAYS.
      </text>
      <text x="79" y="154" className="svg-value">
        ONE EXAM.
      </text>
      <circle cx="352" cy="142" r="27" className="diagram-core" />
      <path d="m347 131 15 11-15 11v-22Z" fill="currentColor" />
      <path d="M79 198h321" className="diagram-wire" />
      <path d="M79 198h170" stroke="currentColor" strokeWidth="2" />
      <circle cx="249" cy="198" r="4" className="diagram-status" />
    </svg>
  )
}

const illustrations = {
  build: MedicationIllustration,
  research: ResearchIllustration,
  security: SecurityIllustration,
  share: VideoIllustration,
}

function Illustration({ kind }: { kind: keyof typeof illustrations }) {
  const SelectedIllustration = illustrations[kind]
  return <SelectedIllustration />
}

export default function Workbench() {
  const [activeIndex, setActiveIndex] = useState(0)
  const project = projects[activeIndex]
  return (
    <section className="workbench-section" aria-labelledby="bench-title">
      <div className="section-heading">
        <div>
          <p className="section-index">
            02 / A few things I've put my hands on
          </p>
          <h2 id="bench-title">The workbench.</h2>
        </div>
        <Link href="/work">
          All work <Arrow />
        </Link>
      </div>
      <div
        className="bench-tabs"
        role="group"
        aria-label="Explore the workbench"
      >
        {projects.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={activeIndex === index}
            onClick={() => setActiveIndex(index)}
          >
            <span>{item.number}</span>
            {item.tab}
          </button>
        ))}
      </div>
      <div className="bench-panel">
        <div key={project.id} className={`bench-visual bench-${project.id} bench-arrive`}>
          <Illustration kind={project.id} />
          <span className="bench-visual-caption">{project.label}</span>
        </div>
        <div className="bench-copy" aria-live="polite" aria-atomic="true">
          <p className="bench-label">{project.label}</p>
          <h3>{project.name}</h3>
          <p className="bench-line">{project.line}</p>
          <p className="bench-description">{project.description}</p>
          <p className="bench-proof">{project.detail}</p>
          {project.link.startsWith('/') ? (
            <Link href={project.link} className="text-link">
              {project.action}
              <Arrow diagonal />
            </Link>
          ) : (
            <a
              href={project.link}
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              {project.action}
              <Arrow diagonal />
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
