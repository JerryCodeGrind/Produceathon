import Link from 'next/link'
import { Backpack, Bed, CirclePersonArmsSpread, MapPin, TramFront, type LucideIcon } from 'lucide-react'
import { VENUE_INFO, ZONES } from '../data/venue'
import { EVENT } from '../data/event'
import { useWorld } from '../world/store'
import './Venue.css'

const INFO_ICONS: Record<string, LucideIcon> = {
  'Getting there': TramFront,
  Overnight: Bed,
  Accessibility: CirclePersonArmsSpread,
  Bring: Backpack,
}

/** The venue, with a 3D model of the floor beside it. Picking a zone flies the model in. */
export default function Venue() {
  const zoneId = useWorld((s) => s.zone)
  const setZone = useWorld((s) => s.setZone)
  const zone = ZONES.find((z) => z.id === zoneId)

  return (
    <section id="venue" className="venue section stage" data-station="venue">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">05 · Venue</span>
          <h2 className="section-title reveal">
            A floor full of <em>music makers.</em>
          </h2>
          <p className="venue__meta mono reveal">
            <span>{EVENT.venue.name}</span>
            <span>{EVENT.venue.address}</span>
            {!EVENT.venue.confirmed && <span className="venue__tbc">Venue TBC</span>}
          </p>
          <p className="section-lede reveal">
            An open floor with big windows and room for a hundred people to make noise at once. Pick a zone to walk the
            floor.
          </p>

          <div className="venue__zones reveal" role="group" aria-label="Zones">
            <button className={`venue__zone ${!zone ? 'is-on' : ''}`} onClick={() => setZone(null)}>
              Whole floor
            </button>
            {ZONES.map((z, i) => (
              <button
                key={z.id}
                className={`venue__zone ${zoneId === z.id ? 'is-on' : ''}`}
                onClick={() => setZone(zoneId === z.id ? null : z.id)}
                aria-pressed={zoneId === z.id}
              >
                <span className="mono">{i + 1}</span> {z.name}
              </button>
            ))}
          </div>

          <div className="venue__card glass" key={zone?.id ?? 'all'}>
            {zone ? (
              <>
                <p className="venue__kicker mono">Zone {ZONES.indexOf(zone) + 1}</p>
                <h3>{zone.name}</h3>
                <p>{zone.blurb}</p>
                <ul>
                  {zone.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <p className="venue__kicker mono">Overview</p>
                <h3>Five zones, one room</h3>
                <p>
                  A main stage for kickoff and the listening party, long tables for producing, vocal booths, a lounge
                  for naps and a fuel bar that never closes.
                </p>
              </>
            )}
          </div>
          <p className="stage__hint mono">Drag the model to turn it · click a pin</p>
        </div>

        <div className="venue__info">
          {VENUE_INFO.map((info, i) => {
            const I = INFO_ICONS[info.title] ?? MapPin
            return (
              <div key={info.title} className="venue__info-item glass reveal" style={{ ['--delay' as string]: `${i * 0.06}s` }}>
                <span className="venue__info-icon">
                  <I size={20} strokeWidth={1.75} aria-hidden />
                </span>
                <h3>{info.title}</h3>
                <p>{info.body}</p>
              </div>
            )
          })}
        </div>

        <div className="venue__map glass reveal">
          <div>
            <p className="venue__kicker mono">Directions</p>
            <p className="venue__address">{EVENT.venue.address}</p>
          </div>
          <div className="venue__map-btns">
            <a className="btn" href={EVENT.venue.mapsUrl} target="_blank" rel="noreferrer">
              Open in Maps <span className="arrow">↗</span>
            </a>
            <Link href="/apply" className="btn btn--primary">
              Apply <span className="arrow">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
