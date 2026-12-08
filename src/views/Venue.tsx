'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import LazyCanvas from '../three/LazyCanvas'
import VenueScene from '../venue/VenueScene'
import { VENUE_INFO, ZONES } from '../data/venue'
import { EVENT } from '../data/event'
import './Venue.css'

export default function Venue() {
  const [active, setActive] = useState<string | null>(null)
  const zone = ZONES.find((z) => z.id === active)
  const pinEls = useRef<(HTMLElement | null)[]>([])

  return (
    <div className="venue">
      <header className="venue__head wrap">
        <span className="eyebrow reveal">Venue</span>
        <h1 className="venue__title reveal">
          A floor full of <em>music makers.</em>
        </h1>
        <p className="venue__meta mono reveal">
          <span>{EVENT.venue.name}</span>
          <span>{EVENT.venue.address}</span>
          {!EVENT.venue.confirmed && <span className="venue__tbc">Venue TBC</span>}
        </p>
        <p className="section-lede reveal">
          An open floor at Shopify&apos;s Toronto office, with big windows and room for a hundred people to make noise
          at once. Tap a zone to walk the floor.
        </p>
      </header>

      <div className="wrap">
        <div className="venue__stage reveal">
          <LazyCanvas
            className="venue__canvas"
            camera={{ position: [14.5, 13.5, 17.5], fov: 30 }}
            fallback={<div className="canvas-fallback">building the floor…</div>}
          >
            <VenueScene active={active} pinEls={pinEls} />
          </LazyCanvas>

          <div className="venue__pins">
            {ZONES.map((z, i) => (
              <button
                key={z.id}
                ref={(el) => {
                  pinEls.current[i] = el
                }}
                className={`venue-pin ${active === z.id ? 'is-on' : ''}`}
                style={{ ['--c' as string]: z.color, opacity: 0 }}
                onClick={() => setActive(active === z.id ? null : z.id)}
              >
                <span className="venue-pin__num">{i + 1}</span>
                <span className="venue-pin__name">{z.name}</span>
              </button>
            ))}
          </div>

          <div className="venue__zones">
            <button className={`venue__zone ${!active ? 'is-on' : ''}`} onClick={() => setActive(null)}>
              Overview
            </button>
            {ZONES.map((z, i) => (
              <button
                key={z.id}
                className={`venue__zone ${active === z.id ? 'is-on' : ''}`}
                style={{ ['--c' as string]: z.color }}
                onClick={() => setActive(z.id)}
              >
                <span className="mono">{i + 1}</span> {z.name}
              </button>
            ))}
          </div>

          {zone ? (
            <div className="venue__card" key={zone.id} style={{ ['--c' as string]: zone.color }}>
              <p className="venue__card-kicker mono">Zone {ZONES.indexOf(zone) + 1}</p>
              <h3>{zone.name}</h3>
              <p>{zone.blurb}</p>
              <ul>
                {zone.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="venue__hint mono">Drag to orbit · tap a pin</p>
          )}
          <p className="venue__disclaimer mono">Stylized mock-up, not to scale</p>
        </div>
      </div>

      <section className="wrap venue__info">
        {VENUE_INFO.map((info, i) => (
          <div key={info.title} className="venue__info-item reveal" style={{ ['--delay' as string]: `${i * 0.06}s` }}>
            <h3>{info.title}</h3>
            <p>{info.body}</p>
          </div>
        ))}
      </section>

      <section className="wrap venue__map reveal">
        <div>
          <span className="eyebrow">Directions</span>
          <h2 className="venue__address">{EVENT.venue.address}</h2>
        </div>
        <div className="venue__map-btns">
          <a className="btn" href={EVENT.venue.mapsUrl} target="_blank" rel="noreferrer">
            Open in Maps <span className="arrow">↗</span>
          </a>
          <Link href="/apply" className="btn btn--primary">
            Apply <span className="arrow">→</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
