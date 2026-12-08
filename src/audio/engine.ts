import * as Tone from 'tone'
import { emitTrigger } from './bus'
import { LEAD_LINE, PROGRESSION, isCustom, type SoundId } from './sounds'
import { STEPS, jamState, useJam } from '../store/jam'

type Ctx = { step: number; bar: number; velocity: number }
type Voice = (time: number, ctx: Ctx) => void

const up = (note: string, semis: number) => Tone.Frequency(note).transpose(semis).toNote()

/**
 * The audio engine. Created lazily on the first user gesture (browsers block
 * audio before that), then shared by the whole site: the hero instruments, the
 * nav "now playing" button and the Jam Room DAW all drive this one sequencer.
 */
class Engine {
  private master!: Tone.Gain
  private limiter!: Tone.Limiter
  private drums!: Tone.Gain
  private reverbSend!: Tone.Gain
  private delaySend!: Tone.Gain
  private fft!: Tone.Analyser
  private wave!: Tone.Analyser
  private voices = {} as Record<SoundId, Voice>
  private custom = new Map<string, Tone.Player>()
  private keys!: Tone.PolySynth<Tone.FMSynth>
  private stepCounter = 0
  private clickBar = 0
  private ready: Promise<void> | null = null
  private scratchGain: Tone.Gain | null = null
  private scratchFilter: Tone.Filter | null = null

  init() {
    if (!this.ready) this.ready = this.build()
    return this.ready
  }

  private async build() {
    await Tone.start()
    const ctx = Tone.getContext()
    ctx.lookAhead = 0.06

    // ── master chain ────────────────────────────────────────────
    this.limiter = new Tone.Limiter(-1).toDestination()
    const comp = new Tone.Compressor({ threshold: -16, ratio: 3, attack: 0.01, release: 0.2 }).connect(this.limiter)
    this.master = new Tone.Gain(0.85).connect(comp)
    this.fft = new Tone.Analyser('fft', 64)
    this.wave = new Tone.Analyser('waveform', 256)
    this.limiter.connect(this.fft)
    this.limiter.connect(this.wave)

    // the reverb impulse renders in the background; no need to wait for it
    const reverb = new Tone.Reverb({ decay: 2.6, preDelay: 0.01, wet: 1 }).connect(this.master)
    this.reverbSend = new Tone.Gain(0.32).connect(reverb)
    const delay = new Tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.32, wet: 1 }).connect(this.master)
    this.delaySend = new Tone.Gain(0.22).connect(delay)
    this.drums = new Tone.Gain(1).connect(this.master)

    // ── scratch: pink noise through a moving band-pass, opened by dragging the record
    this.scratchGain = new Tone.Gain(0).connect(this.master)
    this.scratchFilter = new Tone.Filter({ type: 'bandpass', frequency: 900, Q: 2.5 }).connect(this.scratchGain)
    new Tone.Noise('pink').connect(this.scratchFilter).start()

    // ── drums ───────────────────────────────────────────────────
    const kick = new Tone.MembraneSynth({
      pitchDecay: 0.045,
      octaves: 7,
      envelope: { attack: 0.001, decay: 0.42, sustain: 0.01, release: 0.4 },
      volume: 1,
    }).connect(this.drums)

    const snareNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.16, sustain: 0 },
      volume: -11,
    }).connect(new Tone.Filter(1700, 'highpass').connect(this.drums))
    snareNoise.connect(this.reverbSend)
    const snareBody = new Tone.MembraneSynth({
      pitchDecay: 0.012,
      octaves: 2,
      envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 },
      volume: -9,
    }).connect(this.drums)

    const clapFilter = new Tone.Filter({ frequency: 1150, type: 'bandpass', Q: 1.1 }).connect(this.drums)
    clapFilter.connect(this.reverbSend)
    const clap = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.001, decay: 0.11, sustain: 0 },
      volume: -3,
    }).connect(clapFilter)

    const hatFilter = new Tone.Filter(7200, 'highpass').connect(this.drums)
    const hat = new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.045, sustain: 0 }, volume: -15 }).connect(
      hatFilter,
    )
    const openhat = new Tone.NoiseSynth({ envelope: { attack: 0.002, decay: 0.3, sustain: 0 }, volume: -18 }).connect(
      hatFilter,
    )
    const shaker = new Tone.NoiseSynth({ envelope: { attack: 0.014, decay: 0.07, sustain: 0 }, volume: -17 }).connect(
      new Tone.Filter({ frequency: 5200, type: 'bandpass', Q: 0.8 }).connect(this.drums),
    )
    const cowbell = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.05 },
      volume: -22,
    }).connect(new Tone.Filter({ frequency: 1300, type: 'bandpass', Q: 1.4 }).connect(this.drums))
    const rim = new Tone.MembraneSynth({
      pitchDecay: 0.006,
      octaves: 3,
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
      volume: -10,
    }).connect(this.drums)

    // ── melodic ─────────────────────────────────────────────────
    const bass = new Tone.MembraneSynth({
      pitchDecay: 0.06,
      octaves: 2.5,
      envelope: { attack: 0.002, decay: 1.1, sustain: 0.15, release: 0.6 },
      volume: -2,
    }).connect(new Tone.Distortion(0.22).connect(this.master))

    const keysFilter = new Tone.Filter(2400, 'lowpass').connect(this.master)
    keysFilter.connect(this.reverbSend)
    this.keys = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 3.2,
      oscillator: { type: 'sine' },
      modulation: { type: 'sine' },
      envelope: { attack: 0.005, decay: 1.4, sustain: 0.15, release: 1.1 },
      modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.2 },
      volume: -13,
    }).connect(keysFilter)

    const pluck = new Tone.PluckSynth({ attackNoise: 1.2, dampening: 3800, resonance: 0.92, volume: -4 }).connect(
      this.master,
    )
    pluck.connect(this.delaySend)

    const lead = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      filter: { Q: 2, type: 'lowpass' },
      envelope: { attack: 0.005, decay: 0.2, sustain: 0.3, release: 0.25 },
      filterEnvelope: { attack: 0.001, decay: 0.2, sustain: 0.25, baseFrequency: 320, octaves: 3.4 },
      portamento: 0.02,
      volume: -17,
    }).connect(this.master)
    lead.connect(this.delaySend)

    const voxFilter = new Tone.Filter({ frequency: 900, type: 'bandpass', Q: 3 })
    const vibrato = new Tone.Vibrato(5.5, 0.12).connect(this.master)
    vibrato.connect(this.reverbSend)
    vibrato.connect(this.delaySend)
    voxFilter.connect(vibrato)
    const vox = new Tone.Synth({
      oscillator: { type: 'fatsawtooth', count: 3, spread: 28 },
      envelope: { attack: 0.02, decay: 0.25, sustain: 0.2, release: 0.35 },
      volume: -4,
    }).connect(voxFilter)

    const zap = new Tone.MembraneSynth({
      pitchDecay: 0.22,
      octaves: 6,
      envelope: { attack: 0.001, decay: 0.28, sustain: 0, release: 0.05 },
      volume: -16,
    }).connect(this.master)
    zap.connect(this.delaySend)

    const chordOf = (bar: number) => PROGRESSION[((bar % PROGRESSION.length) + PROGRESSION.length) % PROGRESSION.length]

    this.voices = {
      kick: (t, c) => kick.triggerAttackRelease('C1', '8n', t, c.velocity),
      snare: (t, c) => {
        snareNoise.triggerAttackRelease('16n', t, c.velocity)
        snareBody.triggerAttackRelease('G2', '32n', t, c.velocity)
      },
      clap: (t, c) => {
        clap.triggerAttackRelease('64n', t, c.velocity * 0.7)
        clap.triggerAttackRelease('64n', t + 0.011, c.velocity * 0.8)
        clap.triggerAttackRelease('16n', t + 0.023, c.velocity)
      },
      hat: (t, c) => hat.triggerAttackRelease('32n', t, c.velocity * (c.step % 2 ? 0.6 : 1)),
      openhat: (t, c) => openhat.triggerAttackRelease('8n', t, c.velocity),
      shaker: (t, c) => shaker.triggerAttackRelease('32n', t, c.velocity * (c.step % 2 ? 0.55 : 1)),
      cowbell: (t, c) => cowbell.triggerAttackRelease([540, 800], '16n', t, c.velocity),
      rim: (t, c) => rim.triggerAttackRelease('E5', '32n', t, c.velocity),
      bass: (t, c) => bass.triggerAttackRelease(chordOf(c.bar).root, '4n', t, c.velocity),
      chord: (t, c) => this.keys.triggerAttackRelease(chordOf(c.bar).notes, '4n', t, c.velocity * 0.9),
      pluck: (t, c) => {
        const notes = chordOf(c.bar).notes
        pluck.triggerAttackRelease(up(notes[c.step % notes.length], 12), '8n', t, c.velocity)
      },
      lead: (t, c) => lead.triggerAttackRelease(LEAD_LINE[c.step % LEAD_LINE.length], '16n', t, c.velocity),
      vox: (t, c) => {
        const notes = chordOf(c.bar).notes
        voxFilter.frequency.setValueAtTime(650, t)
        voxFilter.frequency.exponentialRampToValueAtTime(1350, t + 0.14)
        vox.triggerAttackRelease(up(notes[(c.step + 3) % notes.length], 12), '16n', t, c.velocity)
      },
      zap: (t, c) => zap.triggerAttackRelease('C5', '16n', t, c.velocity),
    }

    // keep tempo + swing in sync with the store
    const transport = Tone.getTransport()
    const apply = () => {
      const s = jamState()
      transport.bpm.value = s.bpm
      transport.swing = s.swing
    }
    transport.swingSubdivision = '16n'
    apply()
    useJam.subscribe((s, prev) => {
      if (s.bpm !== prev.bpm || s.swing !== prev.swing) apply()
    })

    transport.scheduleRepeat((time) => {
      const s = jamState()
      const step = this.stepCounter % STEPS
      const bar = Math.floor(this.stepCounter / STEPS)
      const anySolo = s.tracks.some((t) => t.solo)
      for (const t of s.tracks) {
        if (!t.steps[step] || t.muted || (anySolo && !t.solo)) continue
        this.trigger(t.sound, time, { step, bar, velocity: t.volume })
      }
      Tone.getDraw().schedule(() => {
        if (jamState().playing) jamState().setPosition(step, bar)
      }, time)
      this.stepCounter++
    }, '16n')
  }

  private trigger(sound: string, time: number, ctx: Ctx) {
    // If the main thread stalled (background tab, heavy frame), drop late notes
    // instead of letting them pile up on the same instant.
    if (time < Tone.immediate() - 0.04) return
    try {
      if (isCustom(sound)) {
        const player = this.custom.get(sound)
        if (player?.loaded) {
          player.volume.setValueAtTime(Tone.gainToDb(Math.max(0.001, ctx.velocity)), time)
          player.start(time, 0, Math.min(1.6, player.buffer.duration))
        }
      } else {
        this.voices[sound as SoundId]?.(time, ctx)
      }
    } catch {
      // Tone throws if a mono voice is re-triggered at the exact same time; skip it.
      return
    }
    Tone.getDraw().schedule(() => emitTrigger(sound, ctx.velocity), time)
  }

  /** Play a sound right now (instrument clicks, sample previews). */
  async play(sound: string, velocity = 0.9) {
    await this.init()
    const s = jamState()
    const bar = s.playing ? s.bar : this.clickBar++
    const step = s.playing ? Math.max(0, s.step) : Math.floor(Math.random() * STEPS)
    this.trigger(sound, Tone.immediate() + 0.005, { step, bar, velocity })
  }

  /** Computer-keyboard / on-screen piano notes. */
  async note(note: string) {
    await this.init()
    this.keys.triggerAttackRelease(note, '8n', Tone.immediate() + 0.005, 0.8)
    emitTrigger('chord', 0.8)
  }

  async start() {
    await this.init()
    const transport = Tone.getTransport()
    if (transport.state === 'started') return
    this.stepCounter = 0
    transport.position = 0
    transport.start('+0.05')
    jamState().setPlaying(true)
  }

  stop() {
    const transport = Tone.getTransport()
    transport.stop()
    transport.position = 0
    jamState().setPlaying(false)
  }

  async toggle() {
    if (jamState().playing) this.stop()
    else await this.start()
  }

  async loadSample(id: string, file: File) {
    await this.init()
    const url = URL.createObjectURL(file)
    const buffer = await Tone.ToneAudioBuffer.fromUrl(url)
    this.custom.get(id)?.dispose()
    const player = new Tone.Player(buffer).connect(this.drums)
    player.fadeOut = 0.04
    this.custom.set(id, player)
  }

  /** Records `bars` bars of the current beat and resolves with the audio file. */
  async bounce(bars = 4): Promise<Blob | null> {
    await this.init()
    if (!Tone.Recorder.supported) return null
    const recorder = new Tone.Recorder()
    this.limiter.connect(recorder)
    this.stop()
    await recorder.start()
    await this.start()
    const seconds = (bars * 4 * 60) / jamState().bpm
    await new Promise((r) => setTimeout(r, seconds * 1000 + 700))
    this.stop()
    const blob = await recorder.stop()
    recorder.dispose()
    return blob
  }

  /** Record scratch. `speed` is how fast the record is being dragged (radians/second, signed); 0 is silence. */
  scratch(speed: number) {
    if (!this.scratchGain || !this.scratchFilter) return
    const s = Math.min(1, Math.abs(speed) / 14)
    this.scratchGain.gain.rampTo(s * 0.4, 0.025)
    this.scratchFilter.frequency.rampTo(260 + s * (speed > 0 ? 2800 : 1900), 0.025)
  }

  /** dB per frequency bin (-Infinity..0). Empty before init. */
  getFFT(): Float32Array | null {
    return this.fft ? (this.fft.getValue() as Float32Array) : null
  }

  getWaveform(): Float32Array | null {
    return this.wave ? (this.wave.getValue() as Float32Array) : null
  }
}

export const engine = new Engine()
