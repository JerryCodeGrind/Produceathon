import { create } from 'zustand'

/** A stretch of the schedule, in hours from Saturday 00:00. */
export type Focus = { start: number; end: number } | null

type WorldStore = {
  /** venue zone the diorama is focused on */
  zone: string | null
  setZone: (zone: string | null) => void
  /** schedule item the 24-hour dial is pointing at */
  focus: Focus
  setFocus: (focus: Focus) => void
  /** an hour someone clicked on the 3D dial; the agenda highlights the closest item */
  picked: number | null
  pick: (hour: number | null) => void
  /** apply form: 0..1 progress and whether it was sent */
  progress: number
  done: boolean
  setProgress: (progress: number, done?: boolean) => void
}

export const useWorld = create<WorldStore>((set) => ({
  zone: null,
  setZone: (zone) => set({ zone }),
  focus: null,
  setFocus: (focus) => set({ focus }),
  picked: null,
  pick: (picked) => set({ picked }),
  progress: 0,
  done: false,
  setProgress: (progress, done = false) => set({ progress, done }),
}))

/**
 * Values the render loop reads every frame. They live outside React so that
 * scrolling never re-renders anything.
 * `t` is the camera's position along the path, in stations (1.5 = halfway
 * between the second and third section).
 */
export const live = { t: 0, target: 0, count: 1 }
