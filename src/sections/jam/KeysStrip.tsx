import { useEffect, useRef, useState } from 'react'
import { audio } from '../../audio'

const KEYS = [
  { note: 'C4', key: 'a' },
  { note: 'C#4', key: 'w', black: true },
  { note: 'D4', key: 's' },
  { note: 'D#4', key: 'e', black: true },
  { note: 'E4', key: 'd' },
  { note: 'F4', key: 'f' },
  { note: 'F#4', key: 't', black: true },
  { note: 'G4', key: 'g' },
  { note: 'G#4', key: 'y', black: true },
  { note: 'A4', key: 'h' },
  { note: 'A#4', key: 'u', black: true },
  { note: 'B4', key: 'j' },
  { note: 'C5', key: 'k' },
  { note: 'D5', key: 'l' },
]

/** Playable keys: click them or use your computer keyboard (A–L) while the Jam Room is on screen. */
export default function KeysStrip({ active }: { active: boolean }) {
  const [down, setDown] = useState<string[]>([])
  const held = useRef(new Set<string>())

  useEffect(() => {
    if (!active) return
    const onDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return
      const k = KEYS.find((x) => x.key === e.key.toLowerCase())
      if (!k || held.current.has(k.key)) return
      held.current.add(k.key)
      audio.note(k.note)
      setDown([...held.current])
    }
    const onUp = (e: KeyboardEvent) => {
      held.current.delete(e.key.toLowerCase())
      setDown([...held.current])
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [active])

  const whites = KEYS.filter((k) => !k.black)
  return (
    <div className="keys">
      <p className="keys__hint mono">
        Play along: <kbd>A</kbd>–<kbd>L</kbd> on your keyboard
      </p>
      <div className="keys__bed">
        {whites.map((k) => (
          <button
            key={k.note}
            className={`keys__white ${down.includes(k.key) ? 'is-down' : ''}`}
            onPointerDown={() => audio.note(k.note)}
          >
            <span className="mono">{k.key.toUpperCase()}</span>
          </button>
        ))}
        {KEYS.filter((k) => k.black).map((k) => {
          const idx = KEYS.indexOf(k)
          const whiteBefore = KEYS.slice(0, idx).filter((x) => !x.black).length
          return (
            <button
              key={k.note}
              className={`keys__black ${down.includes(k.key) ? 'is-down' : ''}`}
              style={{ left: `calc(${(whiteBefore / whites.length) * 100}% - 2.4%)` }}
              onPointerDown={() => audio.note(k.note)}
            >
              <span className="mono">{k.key.toUpperCase()}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
