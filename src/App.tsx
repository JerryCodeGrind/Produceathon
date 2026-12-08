import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Nav from './components/Nav'
import Footer from './components/Footer'
import { useReveal } from './hooks/useReveal'
import { decodeBeat, useJam } from './store/jam'
import Home from './pages/Home'

const Venue = lazy(() => import('./pages/Venue'))
const Team = lazy(() => import('./pages/Team'))
const Apply = lazy(() => import('./pages/Apply'))
const NotFound = lazy(() => import('./pages/NotFound'))

/** Scroll to top on page change, or to #anchor when there is one. */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash && !hash.startsWith('#beat=')) {
      let tries = 0
      let timer = 0
      const tick = () => {
        const el = document.getElementById(hash.slice(1))
        if (!el) {
          if (tries++ < 20) timer = window.setTimeout(tick, 100)
          return
        }
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        // lazy canvases above can change the page height mid-scroll: settle once more
        timer = window.setTimeout(() => {
          if (Math.abs(el.getBoundingClientRect().top) > 8) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 1100)
      }
      tick()
      return () => window.clearTimeout(timer)
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
  }, [pathname, hash])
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

export default function App() {
  useReveal()
  return (
    <>
      <ScrollManager />
      <SharedBeat />
      <Nav />
      <main>
        <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/venue" element={<Venue />} />
            <Route path="/team" element={<Team />} />
            <Route path="/apply" element={<Apply />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  )
}
