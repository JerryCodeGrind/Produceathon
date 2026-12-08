import { create } from 'zustand'

/**
 * Hero "vibes": four takes on the background so you can compare them live.
 * The hero's switcher cycles through these. Delete the ones you don't like.
 */
export type VibeId = 'golden' | 'midnight' | 'bubblegum' | 'matcha'

export type Vibe = {
  id: VibeId
  label: string
  emoji: string
  bg: string
  blobA: string
  blobB: string
  ink: string
  shadow: string
  ambient: string
  key: string
  rim: string
  sparkle: string
}

export const VIBES: Record<VibeId, Vibe> = {
  golden: {
    id: 'golden',
    shadow: '#FF5B3A',
    label: 'Golden hour',
    emoji: '☀',
    bg: 'linear-gradient(180deg, #ffc49c 0%, #ffb7c9 46%, #fff0da 100%)',
    blobA: '#ff8a5c',
    blobB: '#ffe066',
    ink: '#17122B',
    ambient: '#ffe6d6',
    key: '#fff3e0',
    rim: '#ff7ac8',
    sparkle: '#fff7d1',
  },
  midnight: {
    id: 'midnight',
    shadow: '#7B5CFF',
    label: 'Midnight session',
    emoji: '☾',
    bg: 'linear-gradient(180deg, #0d0a22 0%, #241452 55%, #4c2381 100%)',
    blobA: '#7b5cff',
    blobB: '#ff4fa3',
    ink: '#FFF4E6',
    ambient: '#5a48a8',
    key: '#d6ccff',
    rim: '#ff5b3a',
    sparkle: '#b8f23a',
  },
  bubblegum: {
    id: 'bubblegum',
    shadow: '#FF8AD8',
    label: 'Bubblegum',
    emoji: '✿',
    bg: 'linear-gradient(180deg, #cfe6ff 0%, #f3d4ff 50%, #ffe1f0 100%)',
    blobA: '#9ad8ff',
    blobB: '#ff8ad8',
    ink: '#17122B',
    ambient: '#f2e6ff',
    key: '#ffffff',
    rim: '#7b5cff',
    sparkle: '#ffffff',
  },
  matcha: {
    id: 'matcha',
    shadow: '#3EE0B5',
    label: 'Matcha',
    emoji: '❀',
    bg: 'linear-gradient(180deg, #e4f7c8 0%, #c9f1e2 55%, #fff6e2 100%)',
    blobA: '#b8f23a',
    blobB: '#3ee0b5',
    ink: '#17122B',
    ambient: '#eefbe0',
    key: '#fffbe8',
    rim: '#3ee0b5',
    sparkle: '#ffffff',
  },
}

export const VIBE_ORDER: VibeId[] = ['golden', 'midnight', 'bubblegum', 'matcha']

export const useVibe = create<{ vibe: VibeId; setVibe: (v: VibeId) => void; next: () => void }>((set, get) => ({
  vibe: 'golden',
  setVibe: (vibe) => set({ vibe }),
  next: () => {
    const i = VIBE_ORDER.indexOf(get().vibe)
    set({ vibe: VIBE_ORDER[(i + 1) % VIBE_ORDER.length] })
  },
}))
