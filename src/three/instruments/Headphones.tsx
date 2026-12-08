import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { matte, satin } from '../materials'
import { C } from './palette'

/** Studio headphones; the cups thump along with the hats. */
export default function Headphones() {
  const pulse = usePulse(['hat', 'openhat', 'shaker'], 9)
  const cups = useRef<(THREE.Group | null)[]>([])

  useFrame(() => {
    cups.current.forEach((c, i) => {
      if (!c) return
      const s = 1 + pulse.v * 0.08
      c.scale.set(s, s, s)
      c.position.x = (i === 0 ? -1 : 1) * (1.02 + pulse.v * 0.05)
    })
  })

  return (
    <group>
      {/* band */}
      <mesh position={[0, 0.1, 0]} material={satin(C.shell)}>
        <torusGeometry args={[1.02, 0.09, 16, 48, Math.PI]} />
      </mesh>
      <mesh position={[0, 0.1, 0]} rotation={[0, 0, Math.PI * 0.3]} material={matte(C.paper, 0.85)}>
        <torusGeometry args={[1.0, 0.14, 16, 32, Math.PI * 0.4]} />
      </mesh>
      {[-1, 1].map((side, i) => (
        <group
          key={side}
          ref={(g) => {
            cups.current[i] = g
          }}
          position={[side * 1.02, -0.15, 0]}
        >
          {/* yoke */}
          <mesh position={[0, 0.3, 0]} material={satin(C.shell)}>
            <cylinderGeometry args={[0.07, 0.07, 0.35, 10]} />
          </mesh>
          <group rotation={[0, 0, Math.PI / 2]}>
            <mesh material={satin(C.graphite)}>
              <cylinderGeometry args={[0.44, 0.44, 0.3, 32]} />
            </mesh>
            <mesh position={[0, side * 0.16, 0]} material={satin(C.shell)}>
              <cylinderGeometry args={[0.3, 0.3, 0.04, 32]} />
            </mesh>
            <mesh position={[0, -side * 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} material={matte(C.paper, 0.9)}>
              <torusGeometry args={[0.32, 0.12, 14, 32]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
