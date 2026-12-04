import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import './studio.css'
import './companion-effects.css'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import { DailyFeedProvider } from '@/components/studio/DailyFeed'

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

const DESCRIPTION =
  'Applied AI engineer at IBM Client Engineering. I build agent workflows for enterprise clients and put checks around them: enforced tool-use policy, deterministic validation, and evaluation against human-approved work. AI security research at NYU NSOC, multi-agent research, and things I learn along the way.'

export const metadata: Metadata = {
  metadataBase: new URL('https://ahamedfo.github.io'),
  title: 'Ahamed Fofana | AI, security & things worth building',
  description: DESCRIPTION,
  openGraph: {
    title: 'Ahamed Fofana | AI, security & things worth building',
    description: DESCRIPTION,
    type: 'website',
    images: [{ url: '/portfolio/social-card.png', width: 1200, height: 630, alt: 'Ahamed Fofana: AI builder, security researcher, always a student.' }],
  },
  twitter: { card: 'summary_large_image', images: ['/portfolio/social-card.png'] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('ahamed-studio-theme')==='light')document.documentElement.dataset.theme='light';if(localStorage.getItem('ahamed-studio-motion')==='paused')document.documentElement.dataset.motion='paused'}catch{}" }} />
      </head>
      <body className="min-h-screen bg-canvas font-sans text-ink-muted antialiased">
        <Nav />
        <DailyFeedProvider><main id="main">{children}</main></DailyFeedProvider>
        <Footer />
      </body>
    </html>
  )
}
