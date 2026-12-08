/**
 * Lazy facade over the Tone.js engine. Tone (and its AudioContext) only load
 * on the first interaction, which keeps the initial bundle lighter and avoids
 * the browser's "AudioContext was not allowed to start" warnings.
 */
type EngineModule = typeof import('./engine')
type Engine = EngineModule['engine']

let mod: Promise<EngineModule> | null = null
let loaded: Engine | null = null

const load = () =>
  (mod ??= import('./engine').then((m) => {
    loaded = m.engine
    return m
  }))

export const audio = {
  preload: () => void load(),
  play: (sound: string, velocity?: number) => load().then((m) => m.engine.play(sound, velocity)),
  note: (note: string) => load().then((m) => m.engine.note(note)),
  toggle: () => load().then((m) => m.engine.toggle()),
  start: () => load().then((m) => m.engine.start()),
  stop: () => load().then((m) => m.engine.stop()),
  loadSample: (id: string, file: File) => load().then((m) => m.engine.loadSample(id, file)),
  bounce: (bars?: number) => load().then((m) => m.engine.bounce(bars)),
  /** Called every frame while a record is dragged, so it stays synchronous once loaded. */
  scratch: (speed: number) => {
    if (loaded) {
      loaded.scratch(speed)
      if (speed !== 0) void loaded.init()
    } else if (speed !== 0) void load().then((m) => m.engine.init())
  },
  /** Synchronous reads for visualizers: null until the engine exists. */
  fft: (): Float32Array | null => loaded?.getFFT() ?? null,
  wave: (): Float32Array | null => loaded?.getWaveform() ?? null,
}
