import { PRESETS, useJam } from '../store/jam'
import { audio } from '../audio'
import { RECORD_LOOK } from '../data/records'
import './Listen.css'

/**
 * The listening room: pick a record and it plays on the 3D turntable.
 * Every sound is synthesized live, nothing is streamed.
 */
export default function Listen() {
  const playing = useJam((s) => s.playing)
  const preset = useJam((s) => s.presetName)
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
    <section id="listen" className="section stage section--dark" data-station="turntable">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">03 · Listen</span>
          <h2 className="section-title reveal">
            Put a <em>record</em> on.
          </h2>
          <div className="stage__art" aria-hidden />
          <ul className="notes reveal">
            <li>Pick a record below.</li>
            <li>Tap the vinyl to play or stop.</li>
            <li>Grab it and drag to scratch.</li>
          </ul>

          <h3 className="subhead reveal">The crate</h3>
          <ol className="crate reveal">
            {PRESETS.map((p, i) => {
              const on = p.name === preset && playing
              return (
                <li key={p.name}>
                  <button
                    className={on ? 'is-on' : ''}
                    style={{ ['--label' as string]: RECORD_LOOK[p.name]?.color }}
                    onClick={() => choose(p.name)}
                    onPointerEnter={audio.preload}
                    aria-pressed={on}
                  >
                    <span className="crate__dot" aria-hidden />
                    <span className="mono crate__num">{String(i + 1).padStart(2, '0')}</span>
                    <span>{p.name}</span>
                    <span className="mono crate__bpm">{on ? 'Playing' : `${p.bpm} bpm`}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
