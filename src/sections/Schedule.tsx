import { useEffect, useRef, useState } from 'react'
import { LANES, formatTime } from '../data/schedule'
import { EVENT } from '../data/event'
import { useWorld } from '../world/store'
import './Schedule.css'

type Row = { id: string; name: string; also: string[]; desc: string; start: number; end: number }

/**
 * One line per start time. When a meal starts with something else, it rides
 * along as a quieter "· Lunch" instead of taking its own line.
 */
const ROWS: Row[] = (() => {
  const all = LANES.flatMap((lane) => lane.clips.map((c, i) => ({ ...c, id: `${lane.id}-${i}`, side: lane.id === 'fuel' })))
  all.sort((a, b) => a.start - b.start || Number(a.side) - Number(b.side) || a.end - b.end)
  const rows: Row[] = []
  for (const c of all) {
    const same = rows.find((r) => r.start === c.start)
    if (same) same.also.push(c.name)
    else rows.push({ id: c.id, name: c.name, also: [], desc: c.desc, start: c.start, end: c.end })
  }
  return rows
})()

const day0 = new Date(EVENT.startsAt)
const dateOf = (offset: number) =>
  new Date(day0.getTime() + offset * 864e5).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'America/Toronto' })

const DAYS = [
  { label: 'Saturday', date: dateOf(0), rows: ROWS.filter((x) => x.start < 24) },
  { label: 'Sunday', date: dateOf(1), rows: ROWS.filter((x) => x.start >= 24) },
]

const clock = (h: number) => formatTime(h).slice(4)

/**
 * The run sheet, a day at a time. The line in the middle of the screen (or
 * under the mouse) lights up, and the 3D dial points at it.
 */
export default function Schedule({ flip }: { flip?: boolean }) {
  const [day, setDay] = useState(0)
  const [hovered, setHovered] = useState<string | null>(null)
  const [centred, setCentred] = useState<string | null>(null)
  const [jump, setJump] = useState<string | null>(null)
  const box = useRef<HTMLOListElement>(null)
  const setFocus = useWorld((s) => s.setFocus)
  const picked = useWorld((s) => s.picked)
  const pick = useWorld((s) => s.pick)
  const active = hovered ?? centred

  // the line nearest the middle of the screen is the "current" one while you scroll
  useEffect(() => {
    let raf = 0
    const measure = () => {
      raf = 0
      const el = box.current
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return
      const mid = window.innerHeight * 0.5
      let best: string | null = null
      let dist = Infinity
      el.querySelectorAll<HTMLElement>('[data-id]').forEach((row) => {
        const b = row.getBoundingClientRect()
        const d = Math.abs(b.top + b.height / 2 - mid)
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
  }, [day])

  // tell the dial what to point at
  useEffect(() => {
    const it = ROWS.find((x) => x.id === active)
    setFocus(it ? { start: it.start, end: it.end } : null)
  }, [active, setFocus])

  // someone clicked a time on the dial: open that day and bring the closest line to the middle
  useEffect(() => {
    if (picked === null) return
    const score = (x: Row) => Math.abs(x.start - picked) - (picked >= x.start && picked <= x.end ? 0.25 : 0)
    const best = ROWS.reduce((a, b) => (score(b) < score(a) ? b : a))
    pick(null)
    setDay(best.start >= 24 ? 1 : 0)
    setJump(best.id)
  }, [picked, pick])
  useEffect(() => {
    if (!jump) return
    box.current?.querySelector(`[data-id="${jump}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setJump(null)
  }, [jump, day])

  return (
    <section id="schedule" className={`section stage ${flip ? 'stage--flip' : ''}`} data-station="dial">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">02 · Schedule</span>
          <h2 className="section-title reveal">
            24 hours, <em>roughly.</em>
          </h2>
          <div className="stage__art" aria-hidden />
          <div className="days reveal" role="tablist" aria-label="Day">
            {DAYS.map((d, i) => (
              <button
                key={d.label}
                type="button"
                role="tab"
                id={`day-${i}`}
                aria-selected={day === i}
                aria-controls="agenda"
                className={day === i ? 'is-on' : ''}
                onClick={() => setDay(i)}
              >
                {d.label} <span className="mono">{d.date}</span>
              </button>
            ))}
          </div>
          <ol
            ref={box}
            id="agenda"
            role="tabpanel"
            aria-labelledby={`day-${day}`}
            className="agenda"
            key={day}
            onMouseLeave={() => setHovered(null)}
          >
            {DAYS[day].rows.map((it) => (
              <li
                key={it.id}
                data-id={it.id}
                className={active === it.id ? 'is-active' : ''}
                onMouseEnter={() => setHovered(it.id)}
                title={it.desc}
              >
                <time className="mono">{clock(it.start)}</time>
                <span>
                  {it.name}
                  {it.also.length > 0 && <span className="quiet"> · {it.also.join(', ')}</span>}
                </span>
              </li>
            ))}
          </ol>
          <p className="stage__hint">Click an hour on the dial to jump to it</p>
        </div>
      </div>
    </section>
  )
}
