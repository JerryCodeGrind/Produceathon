import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useJam } from '../store/jam'
import { audio } from '../audio'
import './Nav.css'

const LINKS = [
  { to: '/#about', label: 'About' },
  { to: '/#schedule', label: 'Schedule' },
  { to: '/#listen', label: 'Listen' },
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

export function NowPlaying() {
  const playing = useJam((s) => s.playing)
  const bpm = useJam((s) => s.bpm)
  const preset = useJam((s) => s.presetName)
  return (
    <div className={`nowplaying ${playing ? 'is-playing' : ''}`}>
      <button
        className="nowplaying__btn"
        onClick={() => audio.toggle()}
        onPointerEnter={audio.preload}
        aria-label={playing ? 'Stop the beat' : 'Play the beat'}
      >
        {playing ? (
          <svg viewBox="0 0 24 24" width="14" height="14">
            <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="14" height="14">
            <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
          </svg>
        )}
      </button>
      <Link href="/#listen" className="nowplaying__meta" title="Go to the listening room">
        <span className="nowplaying__eq" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="nowplaying__text mono">
          <span className="nowplaying__label">{playing ? 'Now playing' : 'Press play'}</span>
          <span className="nowplaying__title">
            {preset} · {bpm} bpm
          </span>
        </span>
      </Link>
    </div>
  )
}

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const playing = useJam((s) => s.playing)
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
          <span className={`nav__disc ${playing ? 'is-spinning' : ''}`} aria-hidden />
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
          <NowPlaying />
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
