import { useEffect, useRef, useState, type DragEvent } from 'react'
import { MAX_TRACKS, STEPS, useJam, type Track } from '../../store/jam'
import { soundColor, soundLabel } from '../../audio/sounds'
import { audio } from '../../audio'

export const DND_TYPE = 'application/x-produceathon-sound'

let customCounter = 0

/** Handles a drop of either a library sound or an audio file from the desktop. */
export async function handleDrop(dt: DataTransfer, onSound: (sound: string) => void) {
  const file = Array.from(dt.files).find((f) => f.type.startsWith('audio') || /\.(wav|mp3|ogg|m4a|aiff?|flac)$/i.test(f.name))
  if (file) {
    const id = `custom:${++customCounter}`
    useJam.getState().registerCustom(id, file.name.replace(/\.[^.]+$/, '').slice(0, 18))
    try {
      await audio.loadSample(id, file)
      onSound(id)
      audio.play(id)
    } catch {
      alert("Couldn't decode that file. Try a .wav or .mp3.")
    }
    return
  }
  const sound = dt.getData(DND_TYPE)
  if (sound) {
    onSound(sound)
    audio.play(sound, 0.7)
  }
}

const accepts = (e: DragEvent) => e.dataTransfer.types.includes(DND_TYPE) || e.dataTransfer.types.includes('Files')

function TrackRow({ track, index, armed, onArmedUse }: { track: Track; index: number; armed: string | null; onArmedUse: () => void }) {
  const step = useJam((s) => s.step)
  const customNames = useJam((s) => s.customNames)
  const anySolo = useJam((s) => s.tracks.some((t) => t.solo))
  const { toggleStep, setStep, assignSound, toggleMute, toggleSolo, setVolume, removeTrack } = useJam.getState()
  const [over, setOver] = useState(false)
  const [flash, setFlash] = useState(false)
  const painting = useRef<boolean | null>(null)

  useEffect(() => {
    const up = () => (painting.current = null)
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])

  // flash the header when this track fires
  useEffect(() => {
    if (step >= 0 && track.steps[step] && !track.muted) {
      setFlash(true)
      const id = setTimeout(() => setFlash(false), 90)
      return () => clearTimeout(id)
    }
  }, [step, track.steps, track.muted])

  const color = soundColor(track.sound)
  const silent = track.muted || (anySolo && !track.solo)

  return (
    <div
      className={`rack__row ${over ? 'is-over' : ''} ${silent ? 'is-silent' : ''} ${armed ? 'is-armed' : ''}`}
      style={{ ['--c' as string]: color }}
      onDragOver={(e) => {
        if (!accepts(e)) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        handleDrop(e.dataTransfer, (sound) => assignSound(track.id, sound))
      }}
    >
      <div className={`rack__head ${flash ? 'is-flash' : ''}`}>
        <button
          className="rack__name"
          onClick={() => {
            if (armed) {
              assignSound(track.id, armed)
              onArmedUse()
            }
            audio.play(track.sound, track.volume)
          }}
          title={armed ? 'Tap to put the selected sound here' : 'Preview · drop a sound or audio file here to swap'}
        >
          <span className="rack__dot" />
          <span className="rack__label">{soundLabel(track.sound, customNames)}</span>
          <span className="rack__idx mono">{String(index + 1).padStart(2, '0')}</span>
        </button>
        <button className={`rack__btn ${track.muted ? 'is-on' : ''}`} onClick={() => toggleMute(track.id)} aria-label="Mute">
          M
        </button>
        <button className={`rack__btn rack__btn--s ${track.solo ? 'is-on' : ''}`} onClick={() => toggleSolo(track.id)} aria-label="Solo">
          S
        </button>
        <input
          className="rack__vol"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={track.volume}
          onChange={(e) => setVolume(track.id, Number(e.target.value))}
          aria-label="Volume"
        />
        <button className="rack__x" onClick={() => removeTrack(track.id)} aria-label="Remove track">
          ×
        </button>
      </div>
      <div className="rack__steps">
        {Array.from({ length: STEPS }, (_, i) => (
          <button
            key={i}
            className={`rack__step ${track.steps[i] ? 'is-on' : ''} ${i === step ? 'is-now' : ''} ${Math.floor(i / 4) % 2 ? 'is-alt' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault()
              painting.current = !track.steps[i]
              toggleStep(track.id, i)
              if (!track.steps[i]) audio.play(track.sound, track.volume * 0.8)
            }}
            onPointerEnter={() => {
              if (painting.current !== null) setStep(track.id, i, painting.current)
            }}
            aria-label={`Step ${i + 1}`}
            aria-pressed={track.steps[i]}
          />
        ))}
      </div>
    </div>
  )
}

export default function ChannelRack({ armed, clearArmed }: { armed: string | null; clearArmed: () => void }) {
  const tracks = useJam((s) => s.tracks)
  const step = useJam((s) => s.step)
  const addTrack = useJam((s) => s.addTrack)
  const [over, setOver] = useState(false)

  return (
    <div className="rack">
      <div className="rack__ruler mono">
        <span className="rack__ruler-head">CHANNEL RACK</span>
        <div className="rack__ruler-steps">
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={i === step ? 'is-now' : ''}>
              {i % 4 === 0 ? i / 4 + 1 : '·'}
            </span>
          ))}
        </div>
      </div>
      {tracks.map((t, i) => (
        <TrackRow key={t.id} track={t} index={i} armed={armed} onArmedUse={clearArmed} />
      ))}
      {tracks.length < MAX_TRACKS && (
        <button
          className={`rack__add ${over ? 'is-over' : ''}`}
          onDragOver={(e) => {
            if (!accepts(e)) return
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            handleDrop(e.dataTransfer, (sound) => addTrack(sound))
          }}
          onClick={() => {
            addTrack(armed ?? 'rim')
            clearArmed()
          }}
        >
          + drop a sound (or a .wav from your desktop) here for a new track
        </button>
      )}
    </div>
  )
}
