import { useState } from 'react'
import { CHANNELS } from '../data/prizes'
import { useJam } from '../store/jam'
import { audio } from '../audio'
import './Prizes.css'

const SEGMENTS = 12

/** Categories as channel strips on a mixing desk. Push a fader to read more. */
export default function Prizes() {
  const [sel, setSel] = useState(0)
  const playing = useJam((s) => s.playing)
  const ch = CHANNELS[sel]

  return (
    <section id="prizes" className="prizes section">
      <div className="wrap">
        <span className="eyebrow reveal">Track 04 · categories</span>
        <h2 className="section-title reveal">
          Push a <em>fader.</em>
        </h2>
        <p className="section-lede reveal">
          Six ways to win. Every song is eligible for every channel, so make the thing you want to make.
        </p>

        <div className={`desk reveal ${playing ? 'is-live' : ''}`}>
          <div className="desk__strips">
            {CHANNELS.map((c, i) => (
              <button
                key={c.name}
                className={`strip ${i === sel ? 'is-on' : ''}`}
                style={{ ['--c' as string]: c.color, ['--i' as string]: i }}
                onClick={() => {
                  setSel(i)
                  audio.play('rim', 0.5)
                }}
                onMouseEnter={() => setSel(i)}
                aria-pressed={i === sel}
              >
                <span className="strip__num mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="strip__knob" aria-hidden />
                <span className="strip__meter" aria-hidden>
                  {Array.from({ length: SEGMENTS }, (_, k) => (
                    <i key={k} style={{ ['--k' as string]: k }} />
                  ))}
                </span>
                <span className="strip__fader" aria-hidden>
                  <span className="strip__cap" />
                </span>
                <span className="strip__name">{c.short}</span>
              </button>
            ))}
          </div>
          <div className="desk__master" style={{ ['--c' as string]: ch.color }}>
            <div className="desk__screen" key={sel}>
              <p className="desk__screen-top mono">
                <span>CH {String(sel + 1).padStart(2, '0')}</span>
                <span>{ch.prize}</span>
              </p>
              <h3>{ch.name}</h3>
              <p className="desk__desc">{ch.desc}</p>
              <p className="desk__listen mono">Judges listen for</p>
              <div className="desk__tags">
                {ch.listensFor.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
            <p className="desk__brand mono">PRODUCEATHON · 6-CH DESK</p>
          </div>
        </div>
      </div>
    </section>
  )
}
