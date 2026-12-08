/**
 * The sound library. Every sound is synthesized live with Tone.js,
 * so no audio files ship with the site.
 * `custom:*` ids are reserved for samples people drag into the DAW.
 */
export type SoundId =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'hat'
  | 'openhat'
  | 'shaker'
  | 'cowbell'
  | 'rim'
  | 'bass'
  | 'chord'
  | 'pluck'
  | 'lead'
  | 'vox'
  | 'zap'

export type SoundGroup = 'drums' | 'melodic' | 'fx'

export type SoundDef = {
  id: SoundId
  label: string
  short: string
  group: SoundGroup
  color: string
}

export const SOUNDS: SoundDef[] = [
  { id: 'kick', label: 'Kick', short: 'KCK', group: 'drums', color: '#6A4CFF' },
  { id: 'snare', label: 'Snare', short: 'SNR', group: 'drums', color: '#EDEAE4' },
  { id: 'clap', label: 'Clap', short: 'CLP', group: 'drums', color: '#D8D3CA' },
  { id: 'hat', label: 'Hi-hat', short: 'HAT', group: 'drums', color: '#BEB9B0' },
  { id: 'openhat', label: 'Open hat', short: 'OHT', group: 'drums', color: '#A6A199' },
  { id: 'shaker', label: 'Shaker', short: 'SHK', group: 'drums', color: '#8F8B84' },
  { id: 'cowbell', label: 'Cowbell', short: 'COW', group: 'drums', color: '#C7BAFF' },
  { id: 'rim', label: 'Rimshot', short: 'RIM', group: 'drums', color: '#CBC5BB' },
  { id: 'bass', label: '808', short: '808', group: 'melodic', color: '#7F63FF' },
  { id: 'chord', label: 'Chords', short: 'CHD', group: 'melodic', color: '#9C86FF' },
  { id: 'pluck', label: 'Pluck', short: 'PLK', group: 'melodic', color: '#B6A6FF' },
  { id: 'lead', label: 'Lead', short: 'LED', group: 'melodic', color: '#8A70FF' },
  { id: 'vox', label: 'Vox chop', short: 'VOX', group: 'melodic', color: '#DCD3FF' },
  { id: 'zap', label: 'Zap', short: 'ZAP', group: 'fx', color: '#F5F2EC' },
]

export const SOUND_MAP = Object.fromEntries(SOUNDS.map((s) => [s.id, s])) as Record<SoundId, SoundDef>

export const isCustom = (id: string) => id.startsWith('custom:')

export const soundLabel = (id: string, customNames: Record<string, string>) =>
  isCustom(id) ? customNames[id] ?? 'Sample' : SOUND_MAP[id as SoundId]?.label ?? id

export const soundColor = (id: string) => (isCustom(id) ? '#F4F1EA' : SOUND_MAP[id as SoundId]?.color ?? '#fff')

/** Harmony shared by every melodic voice: one chord per bar, 4-bar loop.
 *  Everything is diatonic to C major / A minor, so any pattern sounds "right". */
export const PROGRESSION = [
  { name: 'Fmaj7', notes: ['F3', 'A3', 'C4', 'E4'], root: 'F1' },
  { name: 'Em7', notes: ['E3', 'G3', 'B3', 'D4'], root: 'E1' },
  { name: 'Am7', notes: ['A2', 'C4', 'E4', 'G4'], root: 'A1' },
  { name: 'Cmaj7', notes: ['C3', 'E3', 'G3', 'B3'], root: 'C2' },
]

/** A hook the lead plays through, one note per 16th step. */
export const LEAD_LINE = ['E5', 'G5', 'A5', 'C6', 'B5', 'A5', 'G5', 'E5', 'D5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5']
