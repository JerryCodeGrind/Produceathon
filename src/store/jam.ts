import { create } from 'zustand'
import { SOUND_MAP, isCustom, type SoundId } from '../audio/sounds'

export const STEPS = 16
export const MAX_TRACKS = 8

export type Track = {
  id: string
  sound: string // SoundId or custom:<id>
  steps: boolean[]
  muted: boolean
  solo: boolean
  volume: number // 0..1
}

type Preset = { name: string; bpm: number; swing: number; tracks: [SoundId, string][] }

const p = (s: string) => s.split('').map((c) => c === 'x')

export const PRESETS: Preset[] = [
  {
    name: 'Lo-fi Sunday',
    bpm: 84,
    swing: 0.35,
    tracks: [
      ['kick', 'x.......x.x.....'],
      ['snare', '....x.......x...'],
      ['hat', 'x.x.x.x.x.x.x.xx'],
      ['chord', 'x.........x.....'],
      ['bass', 'x.......x.x.....'],
      ['vox', '.......x.....x..'],
    ],
  },
  {
    name: 'Warehouse',
    bpm: 124,
    swing: 0.08,
    tracks: [
      ['kick', 'x...x...x...x...'],
      ['clap', '....x.......x...'],
      ['openhat', '..x...x...x...x.'],
      ['hat', 'x.xxx.xxx.xxx.xx'],
      ['chord', '..x..x....x..x..'],
      ['bass', '..x...x...x...x.'],
    ],
  },
  {
    name: 'Trap Toronto',
    bpm: 140,
    swing: 0,
    tracks: [
      ['kick', 'x......x..x.....'],
      ['clap', '........x.......'],
      ['hat', 'x.x.x.xxx.x.x.xx'],
      ['bass', 'x......x..x.....'],
      ['lead', 'x..x..x...x..x..'],
      ['zap', '..............x.'],
    ],
  },
  {
    name: 'Bedroom Pop',
    bpm: 102,
    swing: 0.15,
    tracks: [
      ['kick', 'x.....x.x.......'],
      ['snare', '....x.......x...'],
      ['shaker', 'xxxxxxxxxxxxxxxx'],
      ['chord', 'x...x...x...x...'],
      ['pluck', 'x.xx.x.xx.x.x.xx'],
      ['bass', 'x.....x.x.......'],
    ],
  },
]

let uid = 0
const nextId = () => `t${++uid}`

const tracksFromPreset = (preset: Preset): Track[] =>
  preset.tracks.map(([sound, steps]) => ({
    id: nextId(),
    sound,
    steps: p(steps),
    muted: false,
    solo: false,
    volume: 0.8,
  }))

type JamState = {
  tracks: Track[]
  bpm: number
  swing: number
  playing: boolean
  step: number
  bar: number
  presetName: string
  customNames: Record<string, string>

  setPlaying: (playing: boolean) => void
  setPosition: (step: number, bar: number) => void
  toggleStep: (trackId: string, index: number) => void
  setStep: (trackId: string, index: number, on: boolean) => void
  assignSound: (trackId: string, sound: string) => void
  addTrack: (sound?: string) => void
  removeTrack: (trackId: string) => void
  toggleMute: (trackId: string) => void
  toggleSolo: (trackId: string) => void
  setVolume: (trackId: string, volume: number) => void
  setBpm: (bpm: number) => void
  setSwing: (swing: number) => void
  loadPreset: (name: string) => void
  randomize: () => void
  clear: () => void
  registerCustom: (id: string, name: string) => void
  loadShared: (shared: { bpm: number; swing: number; tracks: { sound: string; steps: boolean[] }[] }) => void
}

const mapTrack = (tracks: Track[], id: string, fn: (t: Track) => Track) =>
  tracks.map((t) => (t.id === id ? fn(t) : t))

/** Musically-informed randomness: each sound has its own "feel". */
function randomSteps(sound: string): boolean[] {
  const r = Math.random
  const g = isCustom(sound) ? 'melodic' : SOUND_MAP[sound as SoundId]?.group
  return Array.from({ length: STEPS }, (_, i) => {
    switch (sound) {
      case 'kick':
        return i === 0 || (i % 4 === 0 && r() < 0.45) || (i % 2 === 0 && r() < 0.18)
      case 'snare':
      case 'clap':
        return i === 4 || i === 12 || (i % 2 === 1 && r() < 0.08)
      case 'hat':
      case 'shaker':
        return i % 2 === 0 ? r() < 0.9 : r() < 0.35
      case 'openhat':
        return i % 4 === 2 && r() < 0.8
      case 'bass':
        return i === 0 || (i % 2 === 0 && r() < 0.25)
      case 'chord':
        return i === 0 || (i % 2 === 0 && r() < 0.15)
      default:
        return g === 'fx' ? r() < 0.06 : r() < 0.22
    }
  })
}

const defaultPreset = PRESETS[0]

export const useJam = create<JamState>((set) => ({
  tracks: tracksFromPreset(defaultPreset),
  bpm: defaultPreset.bpm,
  swing: defaultPreset.swing,
  playing: false,
  step: -1,
  bar: 0,
  presetName: defaultPreset.name,
  customNames: {},

  setPlaying: (playing) => set({ playing, ...(playing ? {} : { step: -1, bar: 0 }) }),
  setPosition: (step, bar) => set({ step, bar }),
  toggleStep: (trackId, index) =>
    set((s) => ({
      tracks: mapTrack(s.tracks, trackId, (t) => ({
        ...t,
        steps: t.steps.map((v, i) => (i === index ? !v : v)),
      })),
      presetName: 'Custom',
    })),
  setStep: (trackId, index, on) =>
    set((s) => ({
      tracks: mapTrack(s.tracks, trackId, (t) =>
        t.steps[index] === on ? t : { ...t, steps: t.steps.map((v, i) => (i === index ? on : v)) },
      ),
      presetName: 'Custom',
    })),
  assignSound: (trackId, sound) =>
    set((s) => ({ tracks: mapTrack(s.tracks, trackId, (t) => ({ ...t, sound })), presetName: 'Custom' })),
  addTrack: (sound = 'rim') =>
    set((s) =>
      s.tracks.length >= MAX_TRACKS
        ? s
        : {
            tracks: [
              ...s.tracks,
              { id: nextId(), sound, steps: Array(STEPS).fill(false), muted: false, solo: false, volume: 0.8 },
            ],
          },
    ),
  removeTrack: (trackId) => set((s) => ({ tracks: s.tracks.filter((t) => t.id !== trackId) })),
  toggleMute: (trackId) => set((s) => ({ tracks: mapTrack(s.tracks, trackId, (t) => ({ ...t, muted: !t.muted })) })),
  toggleSolo: (trackId) => set((s) => ({ tracks: mapTrack(s.tracks, trackId, (t) => ({ ...t, solo: !t.solo })) })),
  setVolume: (trackId, volume) =>
    set((s) => ({ tracks: mapTrack(s.tracks, trackId, (t) => ({ ...t, volume })) })),
  setBpm: (bpm) => set({ bpm: Math.round(Math.min(180, Math.max(60, bpm))) }),
  setSwing: (swing) => set({ swing: Math.min(0.8, Math.max(0, swing)) }),
  loadPreset: (name) => {
    const preset = PRESETS.find((x) => x.name === name)
    if (!preset) return
    set({ tracks: tracksFromPreset(preset), bpm: preset.bpm, swing: preset.swing, presetName: preset.name })
  },
  randomize: () =>
    set((s) => ({
      tracks: s.tracks.map((t) => ({ ...t, steps: randomSteps(t.sound) })),
      presetName: 'Random',
    })),
  clear: () =>
    set((s) => ({ tracks: s.tracks.map((t) => ({ ...t, steps: Array(STEPS).fill(false) })), presetName: 'Custom' })),
  registerCustom: (id, name) => set((s) => ({ customNames: { ...s.customNames, [id]: name } })),
  loadShared: (shared) =>
    set({
      bpm: shared.bpm,
      swing: shared.swing,
      presetName: 'Shared beat',
      tracks: shared.tracks.map((t) => ({
        id: nextId(),
        sound: t.sound,
        steps: t.steps,
        muted: false,
        solo: false,
        volume: 0.8,
      })),
    }),
}))

// Expose read-only access for the audio engine without subscribing React.
export const jamState = () => useJam.getState()

/* ── Share links: #beat=84.35.kick-8a80.snare-0808 ─────────────────── */

const toHex = (steps: boolean[]) =>
  parseInt(steps.map((s) => (s ? '1' : '0')).join(''), 2)
    .toString(16)
    .padStart(4, '0')

const fromHex = (hex: string) =>
  parseInt(hex, 16)
    .toString(2)
    .padStart(STEPS, '0')
    .split('')
    .map((c) => c === '1')

export function encodeBeat(): string {
  const { bpm, swing, tracks } = get()
  const body = tracks
    .filter((t) => !isCustom(t.sound))
    .map((t) => `${t.sound}-${toHex(t.steps)}`)
    .join('.')
  return `${bpm}.${Math.round(swing * 100)}.${body}`
}

export function decodeBeat(code: string) {
  const [bpmS, swingS, ...rest] = code.split('.')
  const bpm = Number(bpmS)
  const swing = Number(swingS) / 100
  if (!Number.isFinite(bpm) || !Number.isFinite(swing)) return null
  const tracks = rest
    .map((chunk) => {
      const [sound, hex] = chunk.split('-')
      if (!SOUND_MAP[sound as SoundId] || !/^[0-9a-f]{1,4}$/i.test(hex ?? '')) return null
      return { sound, steps: fromHex(hex) }
    })
    .filter((t): t is { sound: string; steps: boolean[] } => !!t)
    .slice(0, MAX_TRACKS)
  if (!tracks.length) return null
  return { bpm: Math.min(180, Math.max(60, bpm)), swing: Math.min(0.8, Math.max(0, swing)), tracks }
}

function get() {
  return useJam.getState()
}
