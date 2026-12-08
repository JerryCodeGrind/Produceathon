import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { glow, matte, satin } from '../materials'
import { audio } from '../../audio'
import { C } from './palette'

const KNOBS = [C.accent, C.graphite, C.slate, C.graphite]
const BARS = 9

/** A little desktop synth: live spectrum on the screen, knobs that twist. */
export default function Synth() {
  const pulse = usePulse(['lead', 'zap', 'vox'], 3)
  const knobs = useRef<(THREE.Group | null)[]>([])
  const bars = useRef<(THREE.Mesh | null)[]>([])
  const barMat = useMemo(() => glow(C.accent, 1.2), [])
  const knobTargets = useRef(KNOBS.map(() => 0))
  const lastHits = useRef(0)

  const cables = useMemo(() => {
    const mk = (pts: [number, number, number][]) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, 0.035, 8)
    return [
      mk([
        [0.7, 0.3, -0.55],
        [0.75, 0.55, -0.9],
        [1.05, 0.1, -1.1],
        [1.3, -0.3, -0.7],
        [1.12, 0.3, -0.5],
      ]),
      mk([
        [0.95, 0.3, -0.55],
        [1.1, 0.7, -0.8],
        [1.55, 0.4, -0.3],
        [1.6, -0.2, 0.2],
        [1.2, 0.3, -0.3],
      ]),
    ]
  }, [])

  useFrame((state, dt) => {
    if (pulse.hits !== lastHits.current) {
      lastHits.current = pulse.hits
      knobTargets.current = knobTargets.current.map((v) => v + (Math.random() - 0.5) * 2.4)
    }
    knobs.current.forEach((k, i) => {
      if (k) k.rotation.y += (knobTargets.current[i] - k.rotation.y) * Math.min(1, dt * 8)
    })
    const fft = audio.fft()
    const t = state.clock.elapsedTime
    bars.current.forEach((b, i) => {
      if (!b) return
      let v: number
      if (fft) {
        const db = fft[2 + i * 3] ?? -100
        v = THREE.MathUtils.clamp((db + 90) / 70, 0.05, 1)
      } else {
        v = 0.25 + Math.sin(t * 2 + i * 0.7) * 0.15
      }
      b.scale.y += (v - b.scale.y) * 0.35
      b.position.y = 0.2 + (b.scale.y * 0.36) / 2
    })
    barMat.emissiveIntensity = 0.9 + pulse.v * 1.5
  })

  return (
    <group>
      <RoundedBox args={[2.8, 0.34, 1.7]} radius={0.12} smoothness={4} material={satin(C.shell)} />
      {/* screen */}
      <RoundedBox args={[1.2, 0.06, 0.62]} radius={0.03} position={[-0.65, 0.18, -0.36]} material={matte(C.ink, 0.3)} />
      {Array.from({ length: BARS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            bars.current[i] = m
          }}
          position={[-1.13 + i * 0.12, 0.22, -0.36]}
          material={barMat}
        >
          <boxGeometry args={[0.07, 0.36, 0.07]} />
        </mesh>
      ))}
      {/* knobs */}
      {KNOBS.map((c, i) => (
        <group
          key={i}
          position={[0.35 + (i % 2) * 0.45, 0.24, -0.6 + Math.floor(i / 2) * 0.42]}
          ref={(g) => {
            knobs.current[i] = g
          }}
        >
          <mesh material={satin(c)}>
            <cylinderGeometry args={[0.16, 0.18, 0.16, 24]} />
          </mesh>
          <mesh position={[0, 0.09, 0.09]} material={matte(C.graphite)}>
            <boxGeometry args={[0.035, 0.025, 0.12]} />
          </mesh>
        </group>
      ))}
      {/* jacks */}
      {[0.7, 0.95, 1.2].map((x) => (
        <mesh key={x} position={[x, 0.2, -0.55 + (x === 1.2 ? 0.25 : 0)]} material={matte(C.graphite)}>
          <cylinderGeometry args={[0.05, 0.05, 0.08, 12]} />
        </mesh>
      ))}
      <mesh geometry={cables[0]} material={satin(C.graphite)} />
      <mesh geometry={cables[1]} material={satin(C.accent)} />
      {/* mini keys */}
      {Array.from({ length: 12 }, (_, i) => (
        <RoundedBox
          key={i}
          args={[0.18, 0.08, 0.46]}
          radius={0.03}
          smoothness={2}
          position={[-1.12 + i * 0.205, 0.19, 0.48]}
          material={satin(i % 3 === 1 ? C.graphite : C.white, { roughness: 0.3 })}
        />
      ))}
    </group>
  )
}
