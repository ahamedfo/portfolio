import Link from 'next/link'
import { Mark } from '@/components/studio/Icons'
import { ThemeSwitch } from '@/components/studio/StudioControls'

export default function Nav() {
  return (
    <header className="studio-nav">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="studio-nav-inner">
        <Link href="/" className="home-mark" aria-label="Ahamed Fofana, home">
          <Mark />
          <span>Ahamed's corner</span>
        </Link>
        <nav aria-label="Main">
          <Link href="/work">Work</Link>
          <Link href="/notes">Notes</Link>
          <Link href="/experience">About</Link>
          <ThemeSwitch />
        </nav>
      </div>
    </header>
  )
}
