import Link from 'next/link'
import { profile } from '@/content/profile'
import { Mark } from '@/components/studio/Icons'

export default function Footer() {
  return (
    <footer className="studio-footer">
      <div className="footer-top">
        <Link href="/" aria-label="Home">
          <Mark />
        </Link>
        <p>Still learning. Still building.</p>
        <a href={`mailto:${profile.email}`}>
          Say hello <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Ahamed Fofana</span>
        <div>
          <a href={profile.github}>GitHub</a>
          <a href={profile.linkedin}>LinkedIn</a>
          <a href="https://www.youtube.com/@Ahamed_Ai">YouTube</a>
        </div>
      </div>
      <p className="footer-fineprint">
        A personal space. Client work is described without identifying the
        client.
      </p>
    </footer>
  )
}
