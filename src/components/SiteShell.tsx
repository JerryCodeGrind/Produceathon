'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import Nav from './Nav'
import Footer from './Footer'
import { useReveal } from '../hooks/useReveal'
import { decodeBeat, useJam } from '../store/jam'

/**
 * Next scrolls to #anchors itself. 3D scenes above an anchor can still shift
 * the layout while the page settles, so nudge it into place once more.
 */
function HashSettle() {
  const pathname = usePathname()
  useEffect(() => {
    const hash = window.location.hash
    if (!hash || hash.startsWith('#beat=')) return
    const t = window.setTimeout(() => {
      const el = document.getElementById(hash.slice(1))
      if (el && Math.abs(el.getBoundingClientRect().top) > 8) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 900)
    return () => window.clearTimeout(t)
  }, [pathname])
  return null
}

/** Load a beat someone shared with #beat=… */
function SharedBeat() {
  useEffect(() => {
    const m = window.location.hash.match(/beat=([^&]+)/)
    if (!m) return
    const shared = decodeBeat(decodeURIComponent(m[1]))
    if (shared) {
      useJam.getState().loadShared(shared)
      setTimeout(() => document.getElementById('jam')?.scrollIntoView({ behavior: 'smooth' }), 600)
    }
  }, [])
  return null
}

/** Everything that stays on screen between pages: nav, footer and the shared beat. */
export default function SiteShell({ children }: { children: ReactNode }) {
  useReveal()
  return (
    <>
      <HashSettle />
      <SharedBeat />
      <Nav />
      <main>{children}</main>
      <Footer />
    </>
  )
}
