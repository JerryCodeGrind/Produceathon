import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useJam } from '../store/jam'
import { audio } from '../audio'
import './Nav.css'

const LINKS = [
  { to: '/#about', label: 'About' },
  { to: '/#schedule', label: 'Schedule' },
  { to: '/#jam', label: 'Jam' },
  { to: '/venue', label: 'Venue' },
  { to: '/team', label: 'Team' },
]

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
      <Link to="/#jam" className="nowplaying__meta" title="Edit this beat in the Jam Room">
        <span className="nowplaying__eq" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="nowplaying__text mono">
          <span className="nowplaying__label">{playing ? 'Now playing' : 'Press play'}</span>
          <span className="nowplaying__title">
            {preset} · {bpm}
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
  const location = useLocation()

  useEffect(() => setOpen(false), [location])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="nav__bar">
        <Link to="/" className="nav__logo" aria-label="Produceathon home">
          <span className={`nav__disc ${playing ? 'is-spinning' : ''}`} aria-hidden />
          <span className="nav__word">produceathon</span>
        </Link>

        <nav className="nav__links" aria-label="Main">
          {LINKS.map((l) =>
            l.to.includes('#') ? (
              <Link key={l.to} to={l.to} className="nav__link">
                {l.label}
              </Link>
            ) : (
              <NavLink key={l.to} to={l.to} className="nav__link">
                {l.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="nav__right">
          <NowPlaying />
          <Link to="/apply" className="btn btn--primary btn--sm nav__cta">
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
          <Link key={l.to} to={l.to} className="nav__sheet-link" style={{ ['--i' as string]: i }}>
            <span className="mono">0{i + 1}</span> {l.label}
          </Link>
        ))}
        <Link to="/apply" className="btn btn--primary">
          Apply now <span className="arrow">→</span>
        </Link>
      </div>
    </header>
  )
}
