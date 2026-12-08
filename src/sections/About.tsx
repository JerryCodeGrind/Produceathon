import { useEffect, useRef, useState } from 'react'
import LazyCanvas from '../three/LazyCanvas'
import TurntableScene from './TurntableScene'
import { SIDE_A } from '../data/about'
import { EVENT } from '../data/event'
import { audio } from '../audio'
import { useInView } from '../hooks/useInView'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import './About.css'

const AUTO_MS = 9000

/**
 * "What is it", told as Side A of a record. Click a track to move the
 * tonearm and read its liner notes. It also auto-plays through the list.
 */
export default function About() {
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true)
  const [ref, inView] = useInView<HTMLElement>('-20% 0px')
  const reduced = usePrefersReducedMotion()
  const progress = useRef<HTMLSpanElement>(null)
  const track = SIDE_A[active]

  useEffect(() => {
    if (!auto || !inView || reduced) return
    const el = progress.current
    if (el) {
      el.style.transition = 'none'
      el.style.transform = 'scaleX(0)'
      void el.offsetWidth
      el.style.transition = `transform ${AUTO_MS}ms linear`
      el.style.transform = 'scaleX(1)'
    }
    const id = setTimeout(() => setActive((a) => (a + 1) % SIDE_A.length), AUTO_MS)
    return () => clearTimeout(id)
  }, [active, auto, inView, reduced])

  const choose = (i: number) => {
    setAuto(false)
    setActive(i)
    audio.play('chord', 0.6)
  }

  return (
    <section ref={ref} id="about" className="about section">
      <div className="wrap">
        <div className="about__head">
          <span className="eyebrow reveal">Side A · the concept</span>
          <h2 className="section-title reveal">
            A hackathon,
            <br />
            but you ship <em>songs.</em>
          </h2>
          <p className="section-lede reveal">
            {EVENT.name} is a 24-hour sprint for anyone who makes (or wants to make) music. Put the record on, or pick a
            track.
          </p>
        </div>

        <div className="about__grid">
          <div className="about__deck reveal">
            <LazyCanvas
              className="about__canvas"
              camera={{ position: [0, 5.4, 6.9], fov: 32 }}
              fallback={<div className="canvas-fallback">dusting off the turntable…</div>}
            >
              <TurntableScene index={active} count={SIDE_A.length} color={track.color} title={track.title} />
            </LazyCanvas>
            <div className="about__deck-label mono">
              <span>NOW SPINNING</span>
              <strong>
                0{active + 1}. {track.title}
              </strong>
            </div>
          </div>

          <div className="about__sleeve card reveal" style={{ ['--delay' as string]: '0.1s' }}>
            <div className="about__sleeve-top mono">
              <span>{EVENT.name.toUpperCase()}</span>
              <span>SIDE A</span>
            </div>
            <ol className="about__list">
              {SIDE_A.map((t, i) => (
                <li key={t.title}>
                  <button
                    className={`about__track ${i === active ? 'is-active' : ''}`}
                    onClick={() => choose(i)}
                    style={{ ['--c' as string]: t.color }}
                    aria-pressed={i === active}
                  >
                    <span className="about__num mono">{i === active ? '▶' : `0${i + 1}`}</span>
                    <span className="about__title">
                      {t.title}
                      {t.feat && <span className="about__feat"> ({t.feat})</span>}
                    </span>
                    <span className="about__len mono">{t.length}</span>
                    {i === active && auto && <span ref={progress} className="about__progress" />}
                  </button>
                </li>
              ))}
            </ol>

            <div className="about__notes" key={active} style={{ ['--c' as string]: track.color }}>
              <p className="about__notes-label mono">Liner notes · track 0{active + 1}</p>
              <p className="about__lede">{track.lede}</p>
              <ul>
                {track.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
