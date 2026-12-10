import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import './Nav.css'

const LINKS = [
  { to: '/#about', label: 'About' },
  { to: '/#schedule', label: 'Schedule' },
  { to: '/#listen', label: 'Party' },
  { to: '/#prizes', label: 'Prizes' },
  { to: '/#venue', label: 'Venue' },
  { to: '/#team', label: 'Team' },
  { to: '/#faq', label: 'FAQ' },
]

/** On the home page, the id of the section currently on screen. */
function useCurrentSection(enabled: boolean) {
  const [current, setCurrent] = useState<string | null>(null)
  useEffect(() => {
    if (!enabled) {
      setCurrent(null)
      return
    }
    let raf = 0
    const measure = () => {
      raf = 0
      let id: string | null = null
      for (const l of LINKS) {
        const el = document.getElementById(l.to.slice(2))
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) id = el.id
      }
      setCurrent(id)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [enabled])
  return current
}

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const current = useCurrentSection(pathname === '/')

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="nav__bar">
        <Link href="/" className="nav__logo" aria-label="Produceathon home">
          <span className="nav__disc" aria-hidden />
          <span className="nav__word">produceathon</span>
        </Link>

        <nav className="nav__links" aria-label="Main">
          {LINKS.map((l) => {
            const active = current === l.to.slice(2)
            return (
              <Link
                key={l.to}
                href={l.to}
                className={`nav__link ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {l.label}
              </Link>
            )
          })}
        </nav>

        <div className="nav__right">
          <Link href="/apply" className="btn btn--primary btn--sm nav__cta">
            Apply <span className="arrow">→</span>
          </Link>
          <button className="nav__burger" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className="nav__sheet" hidden={!open}>
        {LINKS.map((l, i) => (
          <Link
            key={l.to}
            href={l.to}
            className="nav__sheet-link"
            style={{ ['--i' as string]: i }}
            onClick={() => setOpen(false)}
          >
            <span className="mono">0{i + 1}</span> {l.label}
          </Link>
        ))}
        <Link href="/apply" className="btn btn--primary nav__sheet-cta" onClick={() => setOpen(false)}>
          Apply now <span className="arrow">→</span>
        </Link>
      </div>
    </header>
  )
}
