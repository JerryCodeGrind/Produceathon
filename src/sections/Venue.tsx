import { ZONES, VENUE_NOTES } from '../data/venue'
import { EVENT } from '../data/event'
import { useWorld } from '../world/store'
import './Venue.css'

/** The venue: where, the zones (each one flies the 3D model in), and the practical bits. */
export default function Venue({ flip }: { flip?: boolean }) {
  const zoneId = useWorld((s) => s.zone)
  const setZone = useWorld((s) => s.setZone)

  return (
    <section id="venue" className={`section stage ${flip ? 'stage--flip' : ''}`} data-station="venue">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">05 · Venue</span>
          <h2 className="section-title reveal">
            A floor full of <em>music makers.</em>
          </h2>
          <p className="lede reveal">
            {EVENT.venue.name}, {EVENT.venue.address.replace(', Toronto, ON', '')}
            {!EVENT.venue.confirmed && <span className="quiet"> (TBC)</span>}
          </p>
          <div className="stage__art" aria-hidden />

          <h3 className="subhead reveal">The zones</h3>
          <ol className="zones reveal">
            {ZONES.map((z, i) => {
              const on = zoneId === z.id
              return (
                <li key={z.id}>
                  <button className={on ? 'is-on' : ''} onClick={() => setZone(on ? null : z.id)} aria-pressed={on}>
                    <span className="mono zones__num">{i + 1}</span>
                    <span>
                      {z.name} <span className="quiet">· {z.blurb}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <h3 className="subhead reveal">Good to know</h3>
          <ul className="notes reveal">
            {VENUE_NOTES.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="venue__map reveal">
            <a className="text-link" href={EVENT.venue.mapsUrl} target="_blank" rel="noreferrer">
              Open in Maps ↗
            </a>
          </p>
        </div>
      </div>
    </section>
  )
}
