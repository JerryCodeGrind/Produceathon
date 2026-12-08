import { useRef, useState } from 'react'
import { PRESETS, encodeBeat, useJam } from '../../store/jam'
import { audio } from '../../audio'

function BpmControl() {
  const bpm = useJam((s) => s.bpm)
  const setBpm = useJam((s) => s.setBpm)
  const drag = useRef<{ y: number; bpm: number } | null>(null)
  return (
    <div className="tp__field">
      <span className="tp__label mono">BPM</span>
      <div className="tp__bpm">
        <button onClick={() => setBpm(bpm - 1)} aria-label="Slower">
          −
        </button>
        <span
          className="tp__lcd mono"
          title="Drag up/down"
          onPointerDown={(e) => {
            ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
            drag.current = { y: e.clientY, bpm }
          }}
          onPointerMove={(e) => {
            if (drag.current) setBpm(drag.current.bpm + (drag.current.y - e.clientY) / 2)
          }}
          onPointerUp={() => (drag.current = null)}
        >
          {bpm}
        </span>
        <button onClick={() => setBpm(bpm + 1)} aria-label="Faster">
          +
        </button>
      </div>
    </div>
  )
}

export default function Transport() {
  const playing = useJam((s) => s.playing)
  const step = useJam((s) => s.step)
  const bar = useJam((s) => s.bar)
  const swing = useJam((s) => s.swing)
  const presetName = useJam((s) => s.presetName)
  const { setSwing, loadPreset, randomize, clear } = useJam.getState()
  const [toast, setToast] = useState<string | null>(null)
  const [bouncing, setBouncing] = useState(false)

  const say = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2200)
  }

  const share = async () => {
    const url = `${window.location.origin}/#beat=${encodeURIComponent(encodeBeat())}`
    try {
      await navigator.clipboard.writeText(url)
      say('Link copied. Send it to a friend')
    } catch {
      window.prompt('Copy your beat link:', url)
    }
  }

  const bounce = async () => {
    if (bouncing) return
    setBouncing(true)
    say('Recording 4 bars…')
    const blob = await audio.bounce(4)
    setBouncing(false)
    if (!blob) return say("Your browser can't record audio, sorry")
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `produceathon-beat.${blob.type.includes('ogg') ? 'ogg' : blob.type.includes('mp4') ? 'm4a' : 'webm'}`
    a.click()
    say('Bounced! Check your downloads')
  }

  const pos = step < 0 ? '001.1.01' : `${String(bar + 1).padStart(3, '0')}.${Math.floor(step / 4) + 1}.${String((step % 4) + 1).padStart(2, '0')}`

  return (
    <div className="tp">
      <button className={`tp__play ${playing ? 'is-playing' : ''}`} onClick={() => audio.toggle()} aria-label={playing ? 'Stop' : 'Play'}>
        {playing ? (
          <svg viewBox="0 0 24 24" width="20" height="20">
            <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
          </svg>
        )}
      </button>
      <div className="tp__field">
        <span className="tp__label mono">Position</span>
        <span className="tp__lcd tp__lcd--pos mono">{pos}</span>
      </div>
      <BpmControl />
      <div className="tp__field">
        <span className="tp__label mono">Swing {Math.round(swing * 100)}%</span>
        <input
          className="tp__swing"
          type="range"
          min={0}
          max={0.8}
          step={0.01}
          value={swing}
          onChange={(e) => setSwing(Number(e.target.value))}
          aria-label="Swing"
        />
      </div>
      <div className="tp__field tp__presets">
        <span className="tp__label mono">Presets</span>
        <div className="tp__preset-row">
          {PRESETS.map((p) => (
            <button key={p.name} className={`tp__preset ${presetName === p.name ? 'is-on' : ''}`} onClick={() => loadPreset(p.name)}>
              {p.name}
            </button>
          ))}
        </div>
      </div>
      <div className="tp__actions">
        <button className="tp__btn" onClick={randomize} title="Randomize every track (musically)">
          🎲 Random
        </button>
        <button className="tp__btn" onClick={clear}>
          Clear
        </button>
        <button className="tp__btn" onClick={share}>
          ↗ Share
        </button>
        <button className={`tp__btn tp__btn--rec ${bouncing ? 'is-rec' : ''}`} onClick={bounce} title="Record 4 bars to an audio file">
          ● {bouncing ? 'Recording' : 'Bounce'}
        </button>
      </div>
      {toast && <div className="tp__toast mono">{toast}</div>}
    </div>
  )
}
