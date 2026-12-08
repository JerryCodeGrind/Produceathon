import { useState } from 'react'
import { SOUNDS, type SoundGroup } from '../../audio/sounds'
import { audio } from '../../audio'
import { DND_TYPE, handleDrop } from './ChannelRack'
import { useJam } from '../../store/jam'

const GROUPS: { id: SoundGroup; label: string }[] = [
  { id: 'drums', label: 'Drums' },
  { id: 'melodic', label: 'Melodic' },
  { id: 'fx', label: 'FX' },
]

/** Sample library: drag a chip onto a track, or tap it then tap a track. */
export default function SoundBrowser({ armed, setArmed }: { armed: string | null; setArmed: (s: string | null) => void }) {
  const [over, setOver] = useState(false)
  const customNames = useJam((s) => s.customNames)
  const addTrack = useJam((s) => s.addTrack)

  return (
    <aside className="browser">
      <p className="browser__title mono">Browser</p>
      {GROUPS.map((g) => (
        <div key={g.id} className="browser__group">
          <p className="browser__group-label mono">{g.label}</p>
          <div className="browser__chips">
            {SOUNDS.filter((s) => s.group === g.id).map((s) => (
              <button
                key={s.id}
                className={`chip ${armed === s.id ? 'is-armed' : ''}`}
                style={{ ['--c' as string]: s.color }}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(DND_TYPE, s.id)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={() => {
                  audio.play(s.id, 0.8)
                  setArmed(armed === s.id ? null : s.id)
                }}
                title="Click to preview · drag onto a track"
              >
                <span className="chip__dot" />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      {Object.keys(customNames).length > 0 && (
        <div className="browser__group">
          <p className="browser__group-label mono">Your samples</p>
          <div className="browser__chips">
            {Object.entries(customNames).map(([id, name]) => (
              <button
                key={id}
                className={`chip ${armed === id ? 'is-armed' : ''}`}
                style={{ ['--c' as string]: '#F4F1EA' }}
                draggable
                onDragStart={(e) => e.dataTransfer.setData(DND_TYPE, id)}
                onClick={() => {
                  audio.play(id)
                  setArmed(armed === id ? null : id)
                }}
              >
                <span className="chip__dot" />
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
      <label
        className={`browser__drop ${over ? 'is-over' : ''}`}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes('Files')) return
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          handleDrop(e.dataTransfer, (sound) => addTrack(sound))
        }}
      >
        <input
          type="file"
          accept="audio/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            const dt = new DataTransfer()
            dt.items.add(file)
            handleDrop(dt, (sound) => addTrack(sound))
            e.target.value = ''
          }}
        />
        <span className="browser__drop-icon">⤓</span>
        <span>
          <strong>Drop your own sample</strong>
          <br />
          .wav / .mp3, or click to pick
        </span>
      </label>
      {armed && <p className="browser__armed mono">Tap a track name to place it ↗</p>}
    </aside>
  )
}
