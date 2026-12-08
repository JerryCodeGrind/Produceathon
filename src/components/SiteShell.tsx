'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import Nav from './Nav'
import Footer from './Footer'
import { useReveal } from '../hooks/useReveal'

// the 3D world behind every page: WebGL only exists in the browser
const World = dynamic(() => import('../world/World'), { ssr: false })

/**
 * Next scrolls to #anchors itself. 3D scenes above an anchor can still shift
 * the layout while the page settles, so nudge it into place once more.
 */
function HashSettle() {
  const pathname = usePathname()
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) return
    const t = window.setTimeout(() => {
      const el = document.getElementById(hash.slice(1))
      if (el && Math.abs(el.getBoundingClientRect().top) > 8) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 900)
    return () => window.clearTimeout(t)
  }, [pathname])
  return null
}

/** Everything that stays on screen between pages: the 3D world, nav and footer. */
export default function SiteShell({ children }: { children: ReactNode }) {
  useReveal()
  return (
    <>
      <World />
      <HashSettle />
      <Nav />
      <main>{children}</main>
      <Footer />
    </>
  )
}
