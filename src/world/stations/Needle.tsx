import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Deck, { ARM_END, ARM_START } from '../parts/Deck'
import { useWorld } from '../store'
import { useSide } from '../frame'
import type { StationProps } from '../World'

/**
 * The apply page: a light turntable whose tonearm moves across the record as
 * you answer each question. Send the form and the record spins up.
 */
export default function Needle({ near }: StationProps) {
  const side = useSide(0.5)
  const progress = useWorld((s) => s.progress)
  const done = useWorld((s) => s.done)
  const root = useRef<THREE.Group>(null)
  const record = useRef<THREE.Group>(null)
  const arm = useRef<THREE.Group>(null)
  const spin = useRef(0.6)

  useFrame((state, rawDt) => {
    if (!near) return
    const dt = Math.min(rawDt, 1 / 30)
    spin.current += ((done ? 6 : 0.8) - spin.current) * Math.min(1, dt * 1.5)
    if (record.current) record.current.rotation.y -= spin.current * dt
    if (arm.current) {
      const want = ARM_START + (ARM_END - ARM_START) * progress
      arm.current.rotation.y += (want - arm.current.rotation.y) * Math.min(1, dt * 4)
    }
    if (root.current) {
      const t = state.clock.elapsedTime
      root.current.rotation.y += (-0.5 + state.pointer.x * 0.12 - root.current.rotation.y) * Math.min(1, dt * 2)
      root.current.rotation.x += (0.7 - state.pointer.y * 0.06 - root.current.rotation.x) * Math.min(1, dt * 2)
      root.current.position.y = side.y + Math.sin(t * 0.6) * 0.05
    }
  })

  return (
    <group ref={root} position={[side.x, side.y, -0.5]} scale={side.s * (side.portrait ? 0.85 : 0.92)}>
      <Deck
        light
        title={done ? 'You’re in' : 'Your application'}
        sub={done ? 'See you there' : 'Side A'}
        labelColor="#6A4CFF"
        labelInk="#F4F3F0"
        record={record}
        arm={arm}
        on={!done}
      />
    </group>
  )
}
