/**
 * A tiny pub/sub that fires whenever a sound actually plays (synced to the
 * audio clock via Tone.Draw). 3D instruments and DOM elements subscribe so the
 * whole site grooves to whatever beat is playing.
 */
type Listener = (soundId: string, velocity: number) => void

const listeners = new Set<Listener>()

export function emitTrigger(soundId: string, velocity = 1) {
  listeners.forEach((l) => l(soundId, velocity))
}

export function onTrigger(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
