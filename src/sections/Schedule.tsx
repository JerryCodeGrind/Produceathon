import { useEffect, useMemo, useRef, useState } from 'react'
import { LANES, formatTime } from '../data/schedule'
import { useWorld } from '../world/store'
import './Schedule.css'

type Item = { id: string; name: string; desc: string; start: number; end: number; lane: string; color: string }

const ITEMS: Item[] = LANES.flatMap((lane) =>
  lane.clips.map((c, i) => ({ id: `${lane.id}-${i}`, ...c, lane: lane.name, color: lane.color })),
).sort((a, b) => a.start - b.start || a.end - b.end)

const DAYS = [
  { id: 0, label: 'Saturday', short: 'Sat' },
  { id: 1, label: 'Sunday', short: 'Sun' },
]

const clock = (h: number) => formatTime(h).slice(4)
const duration = (h: number) => {
  const m = Math.round(h * 60)
  return m >= 120 ? `${Math.round(m / 30) / 2} h` : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`
}

/**
 * The run sheet as a plain agenda: one day at a time, one row per thing.
 * The row in the middle of the screen (or under the mouse) lights up the 3D dial.
 */
export default function Schedule() {
  const [day, setDay] = useState(0)
  const [hovered, setHovered] = useState<string | null>(null)
  const [centred, setCentred] = useState<string | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const setFocus = useWorld((s) => s.setFocus)
  const picked = useWorld((s) => s.picked)
  const pick = useWorld((s) => s.pick)

  const items = useMemo(() => ITEMS.filter((it) => Math.floor(it.start / 24) === day), [day])
  const active = hovered ?? centred

  // the row nearest the middle of the screen is the "current" one while you scroll
  useEffect(() => {
    let raf = 0
    const measure = () => {
      raf = 0
      const ol = list.current
      if (!ol) return
      const box = ol.getBoundingClientRect()
      const mid = window.innerHeight * 0.5
      if (box.bottom < 0 || box.top > window.innerHeight) return
      let best: string | null = null
      let dist = Infinity
      ol.querySelectorAll<HTMLElement>('[data-id]').forEach((row) => {
        const r = row.getBoundingClientRect()
        const d = Math.abs(r.top + r.height / 2 - mid)
        if (d < dist) {
          dist = d
          best = row.dataset.id ?? null
        }
      })
      setCentred(best)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [items])

  // tell the dial what to point at
  useEffect(() => {
    const it = ITEMS.find((x) => x.id === active)
    setFocus(it ? { start: it.start, end: it.end } : null)
  }, [active, setFocus])

  // someone clicked a time on the dial: jump to the closest thing on the agenda
  useEffect(() => {
    if (picked === null) return
    // closest start time, with a small bonus for things that are on at that moment
    const score = (x: Item) => Math.abs(x.start - picked) - (picked >= x.start && picked <= x.end ? 0.25 : 0)
    const best = ITEMS.reduce((a, b) => (score(b) < score(a) ? b : a))
    pick(null)
    setDay(Math.floor(best.start / 24))
    requestAnimationFrame(() =>
      list.current?.querySelector(`[data-id="${best.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    )
  }, [picked, pick])

  return (
    <section id="schedule" className="schedule section stage" data-station="dial">
      <div className="wrap">
        <div className="stage__col stage__col--wide">
          <span className="eyebrow reveal">02 · Schedule</span>
          <h2 className="section-title reveal">
            24 hours, <em>roughly.</em>
          </h2>
          <p className="section-lede reveal">
            Doors Saturday morning, pens down Sunday morning, then the listening party. Everything in between is
            optional except the making.
          </p>

          <div className="agenda__days reveal" role="tablist" aria-label="Day">
            {DAYS.map((d) => (
              <button
                key={d.id}
                role="tab"
                aria-selected={day === d.id}
                className={`agenda__day ${day === d.id ? 'is-on' : ''}`}
                onClick={() => setDay(d.id)}
              >
                {d.label}
                <span className="mono">{ITEMS.filter((x) => Math.floor(x.start / 24) === d.id).length}</span>
              </button>
            ))}
          </div>

          <ol ref={list} className="agenda glass" onMouseLeave={() => setHovered(null)}>
            {items.map((it) => (
              <li
                key={it.id}
                data-id={it.id}
                className={`agenda__row ${active === it.id ? 'is-active' : ''}`}
                style={{ ['--c' as string]: it.color }}
                onMouseEnter={() => setHovered(it.id)}
              >
                <time className="agenda__time mono" dateTime={`PT${Math.round(it.start * 60)}M`}>
                  {clock(it.start)}
                  <span>{duration(it.end - it.start)}</span>
                </time>
                <div className="agenda__body">
                  <h3>{it.name}</h3>
                  <p>{it.desc}</p>
                </div>
                <span className="agenda__tag mono">{it.lane}</span>
              </li>
            ))}
          </ol>
          <p className="stage__hint mono">Click any hour on the dial to jump there</p>
        </div>
      </div>
    </section>
  )
}
