import { useEffect, useRef, useState } from 'react'
import { LANES, formatTime } from '../data/schedule'
import { useWorld } from '../world/store'
import './Schedule.css'

type Item = { id: string; name: string; desc: string; start: number; end: number }

const ITEMS: Item[] = LANES.flatMap((lane) => lane.clips.map((c, i) => ({ id: `${lane.id}-${i}`, ...c }))).sort(
  (a, b) => a.start - b.start || a.end - b.end,
)

const DAYS = [
  { label: 'Saturday', items: ITEMS.filter((x) => x.start < 24) },
  { label: 'Sunday', items: ITEMS.filter((x) => x.start >= 24) },
]

const clock = (h: number) => formatTime(h).slice(4)

/**
 * The run sheet as two plain lists. The line in the middle of the screen
 * (or under the mouse) lights up, and the 3D dial points at it.
 */
export default function Schedule() {
  const [hovered, setHovered] = useState<string | null>(null)
  const [centred, setCentred] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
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
  }, [])

  // tell the dial what to point at
  useEffect(() => {
    const it = ITEMS.find((x) => x.id === active)
    setFocus(it ? { start: it.start, end: it.end } : null)
  }, [active, setFocus])

  // someone clicked a time on the dial: bring the closest line to the middle
  useEffect(() => {
    if (picked === null) return
    const score = (x: Item) => Math.abs(x.start - picked) - (picked >= x.start && picked <= x.end ? 0.25 : 0)
    const best = ITEMS.reduce((a, b) => (score(b) < score(a) ? b : a))
    pick(null)
    box.current?.querySelector(`[data-id="${best.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [picked, pick])

  return (
    <section id="schedule" className="section stage" data-station="dial">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">02 · Schedule</span>
          <h2 className="section-title reveal">
            24 hours, <em>roughly.</em>
          </h2>
          <div className="stage__art" aria-hidden />
          <div ref={box} onMouseLeave={() => setHovered(null)}>
            {DAYS.map((day) => (
              <div key={day.label}>
                <h3 className="subhead">{day.label}</h3>
                <ol className="agenda">
                  {day.items.map((it) => (
                    <li
                      key={it.id}
                      data-id={it.id}
                      className={active === it.id ? 'is-active' : ''}
                      onMouseEnter={() => setHovered(it.id)}
                      title={it.desc}
                    >
                      <time className="mono">{clock(it.start)}</time>
                      <span>{it.name}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <p className="stage__hint">Click an hour on the dial to jump to it</p>
        </div>
      </div>
    </section>
  )
}
