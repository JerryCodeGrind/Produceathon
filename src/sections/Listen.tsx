import { PRESETS, useJam } from '../store/jam'
import { audio } from '../audio'
import { RECORD_LOOK } from '../data/records'
import './Listen.css'

const VIBES: Record<string, string> = {
  'Lo-fi Sunday': 'Dusty drums, warm chords',
  Warehouse: 'Four on the floor',
  'Trap Toronto': 'Rolling hats, big 808',
  'Bedroom Pop': 'Shakers and bright plucks',
}

/**
 * The listening room: pick a record from the crate and it plays on the 3D
 * turntable. Every sound is synthesized live, nothing is streamed.
 */
export default function Listen() {
  const playing = useJam((s) => s.playing)
  const preset = useJam((s) => s.presetName)
  const bpm = useJam((s) => s.bpm)
  const loadPreset = useJam((s) => s.loadPreset)

  const choose = (name: string) => {
    if (name === preset && playing) {
      void audio.stop()
      return
    }
    loadPreset(name)
    void audio.start()
  }

  return (
    <section id="listen" className="listen section stage section--dark" data-station="turntable">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">03 · Listen</span>
          <h2 className="section-title reveal">
            Put a <em>record</em> on.
          </h2>
          <p className="section-lede reveal">
            A taste of the weekend. Pick a record from the crate, then tap the vinyl to start it or grab it and drag to
            scratch. Every sound is synthesized live in your browser.
          </p>

          <ul className="crate reveal" aria-label="Records">
            {PRESETS.map((p) => {
              const look = RECORD_LOOK[p.name]
              const on = p.name === preset
              return (
                <li key={p.name}>
                  <button
                    className={`sleeve ${on ? 'is-on' : ''} ${on && playing ? 'is-playing' : ''}`}
                    style={{ ['--label' as string]: look?.color }}
                    onClick={() => choose(p.name)}
                    onPointerEnter={audio.preload}
                    aria-pressed={on && playing}
                  >
                    <span className="sleeve__disc" aria-hidden>
                      <span />
                    </span>
                    <span className="sleeve__text">
                      <strong>{p.name}</strong>
                      <span className="mono">
                        {p.bpm} BPM · {VIBES[p.name]}
                      </span>
                    </span>
                    <span className="sleeve__state mono">{on && playing ? 'Playing' : 'Play'}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="listen__deck reveal">
            <button className="btn btn--primary" onClick={() => audio.toggle()} onPointerEnter={audio.preload}>
              {playing ? 'Stop' : 'Play'} <span className="mono listen__now">{preset} · {bpm} BPM</span>
            </button>
          </div>
          <p className="stage__hint mono">Tap the record to play · drag it to scratch</p>
        </div>
      </div>
    </section>
  )
}
