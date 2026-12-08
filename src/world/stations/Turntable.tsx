import { useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import Deck, { ARM_REST, ARM_START } from '../parts/Deck'
import { useJam } from '../../store/jam'
import { audio } from '../../audio'
import { fromUi, setGrabbing, useSide, VIOLET } from '../frame'
import type { StationProps } from '../World'
import { RECORD_LOOK } from '../../data/records'


const RPM33 = (33.33 / 60) * Math.PI * 2
const center = new THREE.Vector3()

/**
 * The listening room: a turntable that plays the site's beat. Tap the record
 * (or the button) to start and stop, grab it and drag to scratch.
 */
export default function Turntable({ near }: StationProps) {
  const side = useSide(0.42)
  const playing = useJam((s) => s.playing)
  const preset = useJam((s) => s.presetName)
  const bpm = useJam((s) => s.bpm)
  const look = RECORD_LOOK[preset] ?? RECORD_LOOK['Lo-fi Sunday']
  const { camera, size } = useThree()

  const root = useRef<THREE.Group>(null)
  const record = useRef<THREE.Group>(null)
  const arm = useRef<THREE.Group>(null)
  const spin = useRef(0)
  const held = useRef<{ angle: number; x0: number; y0: number; t0: number; tm: number; speed: number; moved: boolean } | null>(null)

  // the angle of the pointer around the record's centre, on screen
  const screenAngle = (clientX: number, clientY: number) => {
    record.current?.getWorldPosition(center)
    center.project(camera)
    const cx = ((center.x + 1) / 2) * size.width
    const cy = ((1 - center.y) / 2) * size.height
    return Math.atan2(-(clientY - cy), clientX - cx)
  }

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (fromUi(e)) return
    e.stopPropagation()
    ;(e.target as unknown as Element).setPointerCapture?.(e.pointerId)
    const { clientX, clientY } = e.nativeEvent
    const now = performance.now()
    held.current = { angle: screenAngle(clientX, clientY), x0: clientX, y0: clientY, t0: now, tm: now, speed: 0, moved: false }
    audio.preload()
    setGrabbing(true)
  }

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    const h = held.current
    if (!h) return
    ;(e.target as unknown as Element).releasePointerCapture?.(e.pointerId)
    held.current = null
    setGrabbing(false)
    audio.scratch(0)
    const tap = !h.moved && performance.now() - h.t0 < 350
    if (tap) audio.toggle()
  }

  useFrame((state, rawDt) => {
    if (!near) return
    const dt = Math.min(rawDt, 1 / 30)
    const r = record.current
    const h = held.current
    if (r && !h) {
      // back up to speed (or coast to a stop) once it's let go
      const want = playing ? RPM33 : 0
      spin.current += (want - spin.current) * Math.min(1, dt * (playing ? 2.5 : 1.2))
      r.rotation.y -= spin.current * dt
    }
    if (h && performance.now() - h.tm > 60) {
      // held still: silence the scratch
      h.speed *= 0.5
      audio.scratch(0)
    }
    if (arm.current) {
      const want = playing ? ARM_START - 0.04 * Math.sin(state.clock.elapsedTime * 0.05) : ARM_REST
      arm.current.rotation.y += (want - arm.current.rotation.y) * Math.min(1, dt * 3)
    }
    if (root.current) {
      // the deck turns a touch toward the mouse
      const t = state.clock.elapsedTime
      root.current.rotation.y += (-0.38 + state.pointer.x * 0.12 - root.current.rotation.y) * Math.min(1, dt * 2)
      root.current.rotation.x += (0.62 - state.pointer.y * 0.06 - root.current.rotation.x) * Math.min(1, dt * 2)
      root.current.position.y = side.y + Math.sin(t * 0.6) * 0.04
    }
  })

  // the record follows the hand around its centre (pointer capture keeps this coming off the record too)
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const h = held.current
    const r = record.current
    if (!h || !r) return
    const { clientX, clientY } = e.nativeEvent
    if (Math.hypot(clientX - h.x0, clientY - h.y0) > 5) h.moved = true
    const a = screenAngle(clientX, clientY)
    let d = a - h.angle
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    h.angle = a
    r.rotation.y += d
    const now = performance.now()
    const speed = d / Math.max(0.008, (now - h.tm) / 1000)
    h.tm = now
    h.speed += (speed - h.speed) * 0.5
    if (h.moved) audio.scratch(h.speed)
    spin.current = -h.speed
  }

  return (
    <group ref={root} position={[side.x, side.y, 0]} scale={side.s * 0.95}>
      {/* a violet glow behind the deck */}
      <pointLight position={[-3, 3, -3]} color={VIOLET} intensity={26} distance={14} decay={2} />
      <pointLight position={[2.5, 4, 3]} color="#ffffff" intensity={10} distance={12} decay={2} />
      <Deck
        title={preset}
        sub={`${bpm} BPM · Side A`}
        labelColor={look.color}
        labelInk={look.ink}
        record={record}
        arm={arm}
        on={playing}
        meter
        onButton={() => audio.toggle()}
        recordHandlers={{
          onPointerDown: onDown,
          onPointerUp: onUp,
          onPointerMove: onMove,
          onPointerOver: () => (document.body.style.cursor = 'grab'),
          onPointerOut: () => !held.current && (document.body.style.cursor = ''),
        }}
      />
    </group>
  )
}
