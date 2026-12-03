import Link from 'next/link'
import type { ReactNode } from 'react'

export default function InkLink({ href, children, sweep = false }: { href: string; children: ReactNode; sweep?: boolean }) {
  const stroke = sweep ? 'M3 8C27 2 68 2 97 6M18 11c25-3 49-3 67-1' : 'M3 7C30 5 62 9 97 4M8 11c29-1 55-1 77-3'

  return (
    <Link href={href} className="ink-link">
      {children}
      <svg className="ink-underline" viewBox="0 0 100 15" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path className="ink-underline-rest" d={stroke} />
        <path className="ink-underline-draw" d={stroke} pathLength="1" />
      </svg>
    </Link>
  )
}
