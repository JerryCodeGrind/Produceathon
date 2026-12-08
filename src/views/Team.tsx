'use client'

import Link from 'next/link'
import { HISTORY, ME, OPEN_ROLES, SONGS } from '../data/team'
import { EVENT } from '../data/event'
import { useJam } from '../store/jam'
import './Team.css'

/** A short, simple one-pager about the person behind the event. */
export default function Team() {
  const playing = useJam((s) => s.playing)
  const initials = ME.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="team">
      <section className="wrap team__hero">
        <div className={`team__record reveal ${playing ? 'is-spinning' : ''}`} aria-hidden>
          <div className="team__label">{ME.photo ? <img src={ME.photo} alt="" /> : <span>{initials}</span>}</div>
          <span className="team__hole" />
        </div>
        <div className="team__intro">
          <span className="eyebrow reveal">Meet the team</span>
          <h1 className="team__name reveal">
            Hey, I'm {ME.name}.
          </h1>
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
        </div>
      </section>

      <section className="wrap team__block">
        <h2 className="team__h reveal">
          Track record <span className="mono">({HISTORY.length} songs)</span>
        </h2>
        <ol className="team__history">
          {HISTORY.map((h, i) => (
            <li key={h.title} className="reveal" style={{ ['--delay' as string]: `${i * 0.05}s` }}>
              <span className="team__tag mono">{h.tag}</span>
              <strong>{h.title}</strong>
              <span className="team__note">{h.note}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap team__block">
        <h2 className="team__h reveal">Stuff I've put out</h2>
        <div className="team__songs">
          {SONGS.map((s, i) =>
            s.embed ? (
              <iframe
                key={s.title}
                className="team__embed reveal"
                src={s.embed}
                title={s.title}
                loading="lazy"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              />
            ) : (
              <a
                key={s.title}
                className={`team__song reveal ${s.url ? '' : 'is-soon'}`}
                href={s.url || undefined}
                target="_blank"
                rel="noreferrer"
                style={{ ['--a' as string]: s.colors[0], ['--b' as string]: s.colors[1], ['--delay' as string]: `${i * 0.06}s` }}
              >
                <span className="team__cover">
                  <span className="team__cover-title">{s.title}</span>
                  <span className="team__play">▶</span>
                </span>
                <span className="team__song-meta">
                  <strong>{s.title}</strong>
                  <span className="mono">{s.url ? s.meta : `${s.meta} · link soon`}</span>
                </span>
              </a>
            ),
          )}
        </div>
      </section>

      <section className="wrap team__block team__crew">
        <div className="team__crew-card reveal">
          <div>
            <h2 className="team__h">Want in on the crew?</h2>
            <p>{EVENT.name} is a small team right now. If any of these sound like you, say hi.</p>
          </div>
          <ul>
            {OPEN_ROLES.map((r) => (
              <li key={r.role}>
                <strong>{r.role}</strong>
                <span>{r.note}</span>
              </li>
            ))}
          </ul>
          <div className="team__crew-btns">
            <a className="btn btn--ink" href={`mailto:${EVENT.contactEmail}?subject=I want to help with ${EVENT.name}`}>
              Get in touch <span className="arrow">→</span>
            </a>
            <Link href="/apply" className="btn">
              Or just come make music
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
