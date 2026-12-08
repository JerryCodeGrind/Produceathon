import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { chrome, matte, satin } from '../materials'
import { C } from './palette'

/** Retro handheld mic. Sound rings ripple out of the grille on vox chops. */
export default function Mic() {
  const pulse = usePulse(['vox'], 1.6)
  const rings = useRef<(THREE.Mesh | null)[]>([])
  const ringMats = useMemo(
    () =>
      [0, 1, 2].map(
        () => new THREE.MeshBasicMaterial({ color: C.sand, transparent: true, opacity: 0, depthWrite: false }),
      ),
    [],
  )
  const cable = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          [
            [0, -1.6, 0],
            [0.1, -2.1, 0.1],
            [0.6, -2.3, 0.2],
            [1.0, -1.9, -0.1],
            [1.2, -2.4, -0.2],
          ].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
        ),
        40,
        0.04,
        8,
      ),
    [],
  )

  useFrame(() => {
    // three rings, staggered, expanding while the pulse decays
    rings.current.forEach((r, i) => {
      if (!r) return
      const phase = THREE.MathUtils.clamp(1 - pulse.v + i * 0.18, 0, 1.4)
      const s = 0.8 + phase * 1.4
      r.scale.setScalar(s)
      ringMats[i].opacity = pulse.v > 0.01 ? Math.max(0, (1 - phase) * 0.8) : 0
    })
  })

  return (
    <group>
      {/* grille */}
      <mesh position={[0, 0.55, 0]} material={chrome('#d8d4e4')}>
        <sphereGeometry args={[0.55, 32, 24]} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.565, 18, 12]} />
        <meshBasicMaterial color={C.ink} wireframe transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={satin(C.accent)}>
        <torusGeometry args={[0.52, 0.07, 14, 40]} />
      </mesh>
      {/* handle */}
      <mesh position={[0, -0.55, 0]} material={satin(C.graphite)}>
        <cylinderGeometry args={[0.25, 0.16, 1.7, 28]} />
      </mesh>
      <mesh position={[0, 0.08, 0]} material={chrome()}>
        <cylinderGeometry args={[0.3, 0.26, 0.18, 28]} />
      </mesh>
      <RoundedBox args={[0.1, 0.24, 0.06]} radius={0.03} position={[0, -0.3, 0.22]} material={satin(C.shell)} />
      <mesh position={[0, -1.45, 0]} material={chrome()}>
        <cylinderGeometry args={[0.16, 0.12, 0.18, 20]} />
      </mesh>
      <mesh geometry={cable} material={matte(C.ink, 0.5)} />
      {/* sound rings */}
      {ringMats.map((m, i) => (
        <mesh
          key={i}
          ref={(r) => {
            rings.current[i] = r
          }}
          position={[0, 0.55, 0]}
          material={m}
        >
          <torusGeometry args={[0.7, 0.025, 8, 48]} />
        </mesh>
      ))}
    </group>
  )
}
