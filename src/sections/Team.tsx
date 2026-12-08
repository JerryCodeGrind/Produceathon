import { ME, OPEN_ROLES, SONGS } from '../data/team'
import { EVENT } from '../data/event'
import './Team.css'

/** The person behind the event, in a few lines. */
export default function Team() {
  return (
    <section id="team" className="section stage" data-station="portrait">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">06 · Team</span>
          <h2 className="section-title reveal">
            Hey, I&apos;m <em>{ME.name}.</em>
          </h2>
          <p className="team__role mono reveal">{ME.role}</p>
          <div className="stage__art" aria-hidden />
          <ul className="notes reveal">
            {ME.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="team__links reveal">
            {ME.links.map((l) => (
              <a key={l.label} className="text-link" href={l.url} target="_blank" rel="noreferrer">
                {l.label}
              </a>
            ))}
          </p>

          <h3 className="subhead reveal">Songs</h3>
          <ul className="notes reveal">
            {SONGS.map((s) => (
              <li key={s.title}>
                {s.url ? (
                  <a className="text-link" href={s.url} target="_blank" rel="noreferrer">
                    {s.title}
                  </a>
                ) : (
                  s.title
                )}{' '}
                <span className="quiet">· {s.url ? s.meta : `${s.meta}, link soon`}</span>
              </li>
            ))}
          </ul>

          <h3 className="subhead reveal">Help run it</h3>
          <ul className="notes reveal">
            <li>
              {OPEN_ROLES.join(', ')}: we&apos;d love to hear from you.
            </li>
            <li>
              <a className="text-link" href={`mailto:${EVENT.contactEmail}?subject=I want to help with ${EVENT.name}`}>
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
