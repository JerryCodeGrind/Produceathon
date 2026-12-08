import { useEffect, useRef } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { EVENT } from '../data/event'
import { useJam } from '../store/jam'
import { onTrigger } from '../audio/bus'
import { audio } from '../audio'
import './Hero.css'

// WebGL and physics only exist in the browser, so skip this on the server
const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

export default function Hero() {
  const playing = useJam((s) => s.playing)
  const dot = useRef<HTMLSpanElement>(null)

  // the full stop after the title pulses on the kick
  useEffect(
    () =>
      onTrigger((id) => {
        if (id !== 'kick' || !dot.current) return
        dot.current.classList.remove('is-hit')
        void dot.current.offsetWidth
        dot.current.classList.add('is-hit')
      }),
    [],
  )

  return (
    <section className="hero">
      <div className="hero__canvas">
        <HeroScene />
      </div>

      <div className="hero__content wrap">
        <p className="hero__meta mono">
          <span>{EVENT.dateLabel}</span>
          <span>{EVENT.venue.name}</span>
          <span>Free</span>
        </p>
        <h1 className="hero__title">
          Produceathon
          <span ref={dot} className="hero__dot" aria-hidden />
        </h1>
        <p className="hero__sub">
          A 24-hour music hackathon. Bring a beat, <em>leave with a song.</em>
        </p>
        <div className="hero__ctas">
          <Link href="/apply" className="btn btn--primary">
            Apply <span className="arrow">→</span>
          </Link>
          <button className="btn" onClick={() => audio.toggle()} onPointerEnter={audio.preload}>
            <span className={`hero__play ${playing ? 'is-on' : ''}`} aria-hidden />
            {playing ? 'Stop the beat' : 'Play the beat'}
          </button>
        </div>
      </div>

      <p className="hero__hint mono">Grab the gear and throw it</p>
    </section>
  )
}
