import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { EVENT } from '../data/event'
import { onTrigger } from '../audio/bus'
import './Hero.css'

export default function Hero() {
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
    <section className="hero" data-station="studio">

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
          <Link href="/#schedule" className="btn">
            See the schedule
          </Link>
        </div>
      </div>

      <p className="hero__hint mono">Grab the gear and give it a gentle toss</p>
    </section>
  )
}
