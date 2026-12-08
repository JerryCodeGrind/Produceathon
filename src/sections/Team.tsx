import Link from 'next/link'
import { HISTORY, ME, OPEN_ROLES, SONGS } from '../data/team'
import { EVENT } from '../data/event'
import './Team.css'

/** The person behind the event, short and simple. */
export default function Team() {
  return (
    <section id="team" className="team section stage" data-station="portrait">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">06 · Team</span>
          <h2 className="section-title reveal">
            Hey, I&apos;m <em>{ME.name}.</em>
          </h2>
          <p className="team__role mono reveal">{ME.role}</p>
          <div className="team__bio reveal">
            {ME.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="team__links reveal">
            {ME.links.map((l) => (
              <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className="btn btn--sm">
                {l.label} <span className="arrow">↗</span>
              </a>
            ))}
          </div>
          <p className="stage__hint mono reveal">Click the photo to flip it · strum the guitar</p>
        </div>

        <div className="team__grid">
          <div className="team__panel glass reveal">
            <h3 className="team__h">How I got here</h3>
            <ol className="team__history">
              {HISTORY.map((h) => (
                <li key={h.title}>
                  <span className="team__tag mono">{h.tag}</span>
                  <div>
                    <strong>{h.title}</strong>
                    <span>{h.note}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="team__panel glass reveal" style={{ ['--delay' as string]: '0.06s' }}>
            <h3 className="team__h">Songs</h3>
            <ul className="team__songs">
              {SONGS.map((s) => (
                <li key={s.title}>
                  {s.embed ? (
                    <iframe
                      className="team__embed"
                      src={s.embed}
                      title={s.title}
                      loading="lazy"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    />
                  ) : (
                    <a
                      className={`team__song ${s.url ? '' : 'is-soon'}`}
                      href={s.url || undefined}
                      target="_blank"
                      rel="noreferrer"
                      style={{ ['--a' as string]: s.colors[0], ['--b' as string]: s.colors[1] }}
                    >
                      <span className="team__cover" aria-hidden />
                      <span className="team__song-meta">
                        <strong>{s.title}</strong>
                        <span className="mono">{s.url ? s.meta : `${s.meta} · link soon`}</span>
                      </span>
                      {s.url && <span className="arrow">↗</span>}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="team__panel team__crew glass reveal" style={{ ['--delay' as string]: '0.12s' }}>
            <h3 className="team__h">Join the crew</h3>
            <p>{EVENT.name} is a small team right now. If one of these sounds like you, say hi.</p>
            <ul>
              {OPEN_ROLES.map((r) => (
                <li key={r.role}>
                  <strong>{r.role}</strong>
                  <span>{r.note}</span>
                </li>
              ))}
            </ul>
            <div className="team__crew-btns">
              <a className="btn btn--primary btn--sm" href={`mailto:${EVENT.contactEmail}?subject=I want to help with ${EVENT.name}`}>
                Get in touch <span className="arrow">→</span>
              </a>
              <Link href="/apply" className="btn btn--sm">
                Or come make music
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
