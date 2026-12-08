import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { LANES, TIMELINE, formatTime, type Clip, type Lane } from '../data/schedule'
import { useJam } from '../store/jam'
import './Schedule.css'

const HOUR = 92 // px per hour
const HOURS = TIMELINE.to - TIMELINE.from

/** Deterministic fake waveform so every clip looks like audio. */
function waveform(seed: string, width: number) {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  const bars = Math.max(4, Math.floor(width / 5))
  let d = ''
  for (let i = 0; i < bars; i++) {
    h = (h * 1103515245 + 12345) >>> 0
    // rounded so the server and the browser produce the exact same path (no hydration mismatch)
    const amp = Math.round((3 + (((h >>> 16) % 100) / 100) * 11 * (0.6 + 0.4 * Math.sin(i / 3))) * 10) / 10
    d += `M${i * 5 + 2} ${(16 - amp).toFixed(1)}V${(16 + amp).toFixed(1)}`
  }
  return d
}

function ClipView({ clip, lane, selected, onSelect }: { clip: Clip; lane: Lane; selected: boolean; onSelect: () => void }) {
  const left = (clip.start - TIMELINE.from) * HOUR
  const width = (clip.end - clip.start) * HOUR
  const path = useMemo(() => waveform(clip.name + lane.id, width), [clip.name, lane.id, width])
  return (
    <button
      className={`arr__clip ${selected ? 'is-selected' : ''}`}
      style={{ left, width, ['--c' as string]: lane.color }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onSelect}
      title={`${clip.name} · ${formatTime(clip.start)}–${formatTime(clip.end)}`}
    >
      <span className="arr__clip-name">{clip.name}</span>
      <svg className="arr__wave" width={width} height="32" aria-hidden>
        <path d={path} />
      </svg>
    </button>
  )
}

/** The schedule as a DAW arrangement: lanes are tracks, events are clips. */
export default function Schedule() {
  const [t, setT] = useState(10.75)
  const [selected, setSelected] = useState<{ lane: string; name: string } | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const playing = useJam((s) => s.playing)
  const bpm = useJam((s) => s.bpm)

  // While the beat plays, the playhead rolls: 1 hour of event per bar.
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setT((v) => {
        const next = v + dt * (bpm / 60 / 4)
        return next > TIMELINE.to ? TIMELINE.from : next
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, bpm])

  // keep the playhead in view while it rolls
  useEffect(() => {
    if (!playing || !scroller.current) return
    const el = scroller.current
    const x = (t - TIMELINE.from) * HOUR
    if (x < el.scrollLeft + 60 || x > el.scrollLeft + el.clientWidth - 220) {
      el.scrollTo({ left: Math.max(0, x - 120), behavior: 'smooth' })
    }
  }, [t, playing])

  const scrub = (e: RPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    setT(Math.min(TIMELINE.to, Math.max(TIMELINE.from, TIMELINE.from + x / HOUR)))
    setSelected(null)
  }

  const nowPlaying = LANES.flatMap((lane) =>
    lane.clips.filter((c) => t >= c.start && t < c.end).map((c) => ({ lane, clip: c })),
  )
  const focus = selected
    ? LANES.flatMap((lane) => lane.clips.filter((c) => c.name === selected.name && lane.id === selected.lane).map((c) => ({ lane, clip: c })))
    : nowPlaying

  return (
    <section id="schedule" className="schedule section">
      <div className="wrap">
        <span className="eyebrow reveal">Track 02 · the schedule</span>
        <h2 className="section-title reveal">
          The <em>arrangement.</em>
        </h2>
        <p className="section-lede reveal">
          Our 24-hour run sheet, laid out the only way we know how. Drag the playhead, click a clip, or press play up
          top and watch the weekend roll by.
        </p>
      </div>

      <div className="wrap">
        <div className="arr reveal">
          <div className="arr__titlebar mono">
            <span className="arr__lights">
              <i />
              <i />
              <i />
            </span>
            <span>produceathon_weekend.arrangement</span>
            <span className="arr__time">{formatTime(t)}</span>
          </div>

          <div className="arr__body">
            <div className="arr__heads">
              <div className="arr__corner mono">{HOURS}h · 5 tracks</div>
              {LANES.map((lane, i) => (
                <div key={lane.id} className="arr__head" style={{ ['--c' as string]: lane.color }}>
                  <span className="arr__chip" />
                  <span className="arr__lane-name">{lane.name}</span>
                  <span className="arr__ms mono">
                    <b>M</b>
                    <b>S</b>
                  </span>
                  <span className="arr__lane-num mono">{i + 1}</span>
                </div>
              ))}
            </div>

            <div className="arr__scroll" ref={scroller}>
              <div className="arr__canvas" style={{ width: HOURS * HOUR }} onPointerDown={scrub}>
                <div
                  className="arr__ruler mono"
                  onPointerMove={(e) => e.buttons === 1 && scrub(e as RPointerEvent<HTMLDivElement>)}
                >
                  {Array.from({ length: HOURS + 1 }, (_, i) => {
                    const h = TIMELINE.from + i
                    const label = h % 24 === 0 ? 'SUN 00' : String(h % 24).padStart(2, '0')
                    return (
                      <span key={h} className={`arr__tick ${h % 24 === 0 ? 'is-day' : ''}`} style={{ left: i * HOUR }}>
                        {label}
                      </span>
                    )
                  })}
                </div>
                {LANES.map((lane) => (
                  <div key={lane.id} className="arr__lane">
                    {lane.clips.map((clip) => (
                      <ClipView
                        key={clip.name + clip.start}
                        clip={clip}
                        lane={lane}
                        selected={selected?.name === clip.name && selected.lane === lane.id}
                        onSelect={() => {
                          setSelected({ lane: lane.id, name: clip.name })
                          setT(clip.start)
                        }}
                      />
                    ))}
                  </div>
                ))}
                <div className="arr__playhead" style={{ left: (t - TIMELINE.from) * HOUR }}>
                  <span />
                </div>
              </div>
            </div>
          </div>

          <div className="arr__inspector">
            <div className="arr__inspector-time">
              <span className="mono">{selected ? 'Clip' : 'At'}</span>
              <strong className="mono">{formatTime(focus[0]?.clip.start ?? t)}</strong>
            </div>
            <div className="arr__inspector-list">
              {focus.length === 0 && <p className="arr__empty">Nothing scheduled. Probably a good time to finish that hook.</p>}
              {focus.map(({ lane, clip }) => (
                <div key={lane.id + clip.name} className="arr__info" style={{ ['--c' as string]: lane.color }}>
                  <span className="arr__info-lane mono">{lane.name}</span>
                  <strong>{clip.name}</strong>
                  <span className="arr__info-time mono">
                    {formatTime(clip.start)} → {formatTime(clip.end)}
                  </span>
                  <p>{clip.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
