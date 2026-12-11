import { ME, OPEN_ROLES } from '../data/team'
import { EVENT } from '../data/event'
import './Team.css'

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/** The person behind the event, in a few lines. */
export default function Team({ flip }: { flip?: boolean }) {
  return (
    <section id="team" className={`section stage ${flip ? 'stage--flip' : ''}`} data-station="portrait">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">06 · Team</span>
          <h2 className="section-title reveal">
            Hey, I’m <em>{ME.first}.</em>
          </h2>
          <p className="team__role mono reveal">{ME.role}</p>
          <div className="stage__art" aria-hidden />
          <p className="lede reveal">{ME.intro}</p>

          <h3 className="subhead reveal">Things I’ve built</h3>
          <ul className="notes reveal">
            {ME.built.map((b) => (
              <li key={b.name}>
                {b.name} <span className="quiet">· {b.what}</span>
                <span className="team__award mono">{b.award}</span>
              </li>
            ))}
          </ul>

          <h3 className="subhead reveal">Before this</h3>
          <ul className="notes reveal">
            {ME.ran.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="team__links reveal">
            {ME.links.map((l) => (
              <a key={l.label} className="text-link" href={l.url} target="_blank" rel="noreferrer">
                {l.label} ↗
              </a>
            ))}
          </p>

          <h3 className="subhead reveal">Help run it</h3>
          <ul className="notes reveal">
            <li>
              Looking for {list(OPEN_ROLES)}.{' '}
              <a className="text-link" href={`mailto:${EVENT.contactEmail}?subject=Helping with ${EVENT.name}`}>
                Get in touch
              </a>
            </li>
          </ul>
          <p className="stage__hint">Click the photo to flip it · strum the guitar</p>
        </div>
      </div>
    </section>
  )
}
