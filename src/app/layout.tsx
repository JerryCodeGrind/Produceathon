import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '../styles/global.css'
import SiteShell from '../components/SiteShell'
import { EVENT } from '../data/event'

export const metadata: Metadata = {
  title: {
    default: `${EVENT.name} · a music hackathon`,
    template: `%s · ${EVENT.name}`,
  },
  description: `${EVENT.name}: a 24-hour music hackathon in ${EVENT.city}. Producers, vocalists, songwriters and the musically curious make songs from scratch.`,
  icons: { icon: '/favicon.svg' },
}

export const viewport: Viewport = {
  themeColor: '#F4F3F0',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior lets Next turn smooth scrolling off during route changes
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  )
}
