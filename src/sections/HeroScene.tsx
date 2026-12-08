import { Suspense, type ReactNode } from 'react'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer, Sparkles } from '@react-three/drei'
import MouseParallax from '../three/MouseParallax'
import InstrumentRig from '../three/InstrumentRig'
import Keyboard from '../three/instruments/Keyboard'
import Guitar from '../three/instruments/Guitar'
import { KickDrum, Snare } from '../three/instruments/Drums'
import Synth from '../three/instruments/Synth'
import Mic from '../three/instruments/Mic'
import Headphones from '../three/instruments/Headphones'
import Speaker from '../three/instruments/Speaker'
import Cassette from '../three/instruments/Cassette'
import Vinyl from '../three/instruments/Vinyl'
import PadController from '../three/instruments/PadController'
import Maracas from '../three/instruments/Maracas'
import Note from '../three/instruments/Note'
import { C } from '../three/instruments/palette'
import { VIBES, useVibe } from '../store/vibe'
import { useJam } from '../store/jam'
import { SOUND_MAP, type SoundId } from '../audio/sounds'
import { audio } from '../audio'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

export type Pop = { x: number; y: number; text: string; color: string }

type Slot = {
  key: string
  el: ReactNode
  /** screen-space placement: fx/fy are -1..1 of the half-viewport, z is depth */
  at: [number, number, number]
  rot: [number, number, number]
  scale: number
  sound?: SoundId
  toggle?: boolean
  reactTo?: string[]
}

const SLOTS: Slot[] = [
  { key: 'keys', el: <Keyboard />, at: [-0.6, 0.56, -0.5], rot: [0.62, 0.32, -0.1], scale: 0.62, sound: 'chord', reactTo: ['chord'] },
  { key: 'mic', el: <Mic />, at: [-0.08, 0.74, -2.5], rot: [0.1, 0, -0.42], scale: 0.62, sound: 'vox', reactTo: ['vox'] },
  { key: 'vinyl', el: <Vinyl />, at: [0.5, 0.6, -1.6], rot: [0.08, -0.38, 0.14], scale: 0.7, toggle: true },
  { key: 'pads', el: <PadController />, at: [0.17, 0.83, -4], rot: [1.0, -0.15, 0.12], scale: 0.62, sound: 'clap', reactTo: ['clap'] },
  { key: 'speaker', el: <Speaker />, at: [0.92, 0.0, -2.6], rot: [0.02, -0.5, 0.06], scale: 0.78, sound: 'bass', reactTo: ['bass'] },
  { key: 'guitar', el: <Guitar />, at: [0.66, -0.42, 0.8], rot: [0.12, -0.32, -0.62], scale: 0.42, sound: 'pluck', reactTo: ['pluck'] },
  { key: 'synth', el: <Synth />, at: [0.2, -0.7, 1.2], rot: [0.85, -0.18, 0.08], scale: 0.56, sound: 'lead', reactTo: ['lead'] },
  { key: 'kick', el: <KickDrum />, at: [-0.64, -0.5, 0.2], rot: [0.05, 0.42, 0.08], scale: 0.62, sound: 'kick', reactTo: ['kick'] },
  { key: 'snare', el: <Snare />, at: [0.92, -0.8, -1.2], rot: [0.55, 0.2, -0.15], scale: 0.62, sound: 'snare' },
  { key: 'headphones', el: <Headphones />, at: [-0.2, -0.78, 2.2], rot: [-0.25, 0.35, 0.2], scale: 0.48, sound: 'hat' },
  { key: 'cassette', el: <Cassette />, at: [-0.93, 0.08, -2.2], rot: [0.18, 0.55, 0.22], scale: 0.6, sound: 'zap', reactTo: ['zap'] },
  { key: 'maracas', el: <Maracas />, at: [-0.34, 0.86, -5], rot: [0.1, 0.2, 0.3], scale: 0.7, sound: 'shaker' },
  { key: 'note1', el: <Note color={C.grape} />, at: [-0.45, 0.2, -6], rot: [0, 0.3, -0.2], scale: 0.55, sound: 'cowbell', reactTo: ['cowbell', 'rim'] },
  { key: 'note2', el: <Note color={C.tomato} beamed />, at: [0.42, -0.08, -6], rot: [0, -0.3, 0.15], scale: 0.5, sound: 'cowbell', reactTo: ['cowbell', 'rim'] },
  { key: 'note3', el: <Note color={C.mint} />, at: [0.78, 0.9, -3], rot: [0, -0.2, 0.25], scale: 0.4, sound: 'cowbell', reactTo: ['cowbell'] },
  { key: 'note4', el: <Note color={C.butter} beamed />, at: [-0.85, -0.92, -1.5], rot: [0, 0.2, -0.2], scale: 0.38, sound: 'cowbell', reactTo: ['cowbell'] },
]

const CAM_Z = 10

function Instruments({ onPop }: { onPop: (p: Pop) => void }) {
  const { viewport, size } = useThree()
  const portrait = size.width < size.height * 0.9
  const hw = viewport.width / 2
  const hh = viewport.height / 2
  const s = portrait ? Math.min(viewport.width / 6.2, 0.85) : Math.min(viewport.width / 11.5, viewport.height / 6.3, 1.3)

  return (
    <>
      {SLOTS.map((slot, i) => {
        let [fx, fy] = slot.at
        const z = slot.at[2]
        if (portrait) {
          // keep the middle band clear for the title on tall screens
          fy = Math.sign(fy || 1) * (0.4 + Math.abs(fy) * 0.58)
          fx *= 0.9
        }
        // compensate for perspective so fx/fy stay in screen space at any depth
        const k = (CAM_Z - z) / CAM_Z
        const position: [number, number, number] = [fx * hw * k, fy * hh * k, z]
        const def = slot.sound ? SOUND_MAP[slot.sound] : undefined
        const onPlay = (e: ThreeEvent<MouseEvent>) => {
          const { clientX: x, clientY: y } = e.nativeEvent
          if (slot.toggle) {
            const wasPlaying = useJam.getState().playing
            audio.toggle()
            onPop({ x, y, text: wasPlaying ? '■ beat off' : '▶ needle drop', color: C.butter })
          } else if (slot.sound) {
            audio.play(slot.sound)
            onPop({
              x,
              y,
              text: slot.sound === 'cowbell' ? 'more cowbell' : (def?.label ?? slot.sound),
              color: def?.color ?? C.cream,
            })
          }
        }
        return (
          <InstrumentRig
            key={slot.key}
            label={slot.key}
            seed={i}
            position={position}
            rotation={slot.rot}
            scale={slot.scale * s}
            reactTo={slot.reactTo}
            onPlay={onPlay}
          >
            {slot.el}
          </InstrumentRig>
        )
      })}
    </>
  )
}

export default function HeroScene({ onPop }: { onPop: (p: Pop) => void }) {
  const vibe = VIBES[useVibe((s) => s.vibe)]
  const reduced = usePrefersReducedMotion()
  const night = vibe.id === 'midnight'

  return (
    <Canvas
      camera={{ position: [0, 0, CAM_Z], fov: 35, near: 0.1, far: 60 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => (document.body.style.cursor = '')}
    >
      <ambientLight intensity={night ? 0.55 : 0.85} color={vibe.ambient} />
      <directionalLight position={[4, 7, 8]} intensity={night ? 1.6 : 2.3} color={vibe.key} />
      <directionalLight position={[-7, -3, -2]} intensity={night ? 2.4 : 1.4} color={vibe.rim} />
      <Suspense fallback={null}>
        <Environment key={vibe.id} resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.2} position={[0, 6, -4]} scale={[12, 3, 1]} color="#ffffff" />
          <Lightformer form="circle" intensity={2.6} position={[6, 2, 5]} scale={3} color={vibe.key} />
          <Lightformer form="ring" intensity={2.2} position={[-6, -1, 4]} scale={4} color={vibe.rim} />
          <Lightformer form="rect" intensity={1} position={[0, -6, 2]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} color={vibe.blobA} />
        </Environment>
      </Suspense>
      <MouseParallax strength={0.9} dampingFactor={0.06} isEnabled={!reduced} />
      <Instruments onPop={onPop} />
      <Sparkles count={70} scale={[16, 9, 8]} size={3.2} speed={reduced ? 0 : 0.35} color={vibe.sparkle} opacity={0.9} />
    </Canvas>
  )
}
