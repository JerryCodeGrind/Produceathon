import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { onTrigger } from '../../audio/bus'
import { SOUNDS } from '../../audio/sounds'
import { glow, matte, toy } from '../materials'
import { C } from './palette'

/**
 * 4×4 pad controller. Every sound in the library owns a pad, so when the beat
 * plays you can literally watch the pattern light up.
 */
export default function PadController() {
  const mats = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const color = SOUNDS[i]?.color ?? (i % 2 ? C.cream : C.peach)
        return glow(color, 0)
      }),
    [],
  )
  const levels = useRef<number[]>(Array(16).fill(0))

  useEffect(
    () =>
      onTrigger((id, velocity) => {
        let idx = SOUNDS.findIndex((s) => s.id === id)
        if (idx < 0) idx = 14 + (id.length % 2) // custom samples
        levels.current[idx] = 0.6 + velocity * 1.4
      }),
    [],
  )

  useFrame((_, dt) => {
    mats.forEach((m, i) => {
      levels.current[i] = Math.max(0, levels.current[i] - dt * 5)
      m.emissiveIntensity = levels.current[i]
    })
  })

  return (
    <group>
      <RoundedBox args={[1.9, 0.26, 2.2]} radius={0.12} smoothness={4} material={toy(C.ink, { roughness: 0.5 })} />
      <RoundedBox args={[0.9, 0.04, 0.32]} radius={0.03} position={[-0.38, 0.14, -0.82]} material={glow(C.mint, 0.5)} />
      {[0.35, 0.68].map((x) => (
        <mesh key={x} position={[x, 0.18, -0.82]} material={toy(C.tomato)}>
          <cylinderGeometry args={[0.11, 0.12, 0.12, 20]} />
        </mesh>
      ))}
      {mats.map((m, i) => (
        <RoundedBox
          key={i}
          args={[0.36, 0.1, 0.36]}
          radius={0.06}
          smoothness={3}
          position={[-0.6 + (i % 4) * 0.4, 0.16, -0.38 + Math.floor(i / 4) * 0.4]}
          material={m}
        />
      ))}
      <mesh position={[0, 0.131, 1.0]} rotation={[-Math.PI / 2, 0, 0]} material={matte(C.cream)}>
        <planeGeometry args={[1.5, 0.04]} />
      </mesh>
    </group>
  )
}
