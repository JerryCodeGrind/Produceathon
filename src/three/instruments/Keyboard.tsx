import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { matte, satin } from '../materials'
import { C } from './palette'

const WHITE = 13
const KEY_W = 0.2
const GAP = 0.022
const BLACK_AFTER = [0, 1, 3, 4, 5, 7, 8, 10, 11]

/** A chunky 2-octave MIDI controller. Keys press down when chords play. */
export default function Keyboard() {
  const pulse = usePulse(['chord'], 3.5)
  const whiteKeys = useRef<(THREE.Mesh | null)[]>([])
  const blackKeys = useRef<(THREE.Mesh | null)[]>([])
  const pressed = useRef<number[]>([])
  const lastHits = useRef(0)
  // pads are quiet grey until a chord lights them violet
  const padMats = useMemo(
    () =>
      Array.from(
        { length: 6 },
        () => new THREE.MeshStandardMaterial({ color: C.stone, emissive: C.accent, emissiveIntensity: 0, roughness: 0.55 }),
      ),
    [],
  )
  const knobs = useRef<(THREE.Mesh | null)[]>([])

  const x0 = -((WHITE - 1) * (KEY_W + GAP)) / 2

  useFrame((state) => {
    if (pulse.hits !== lastHits.current) {
      lastHits.current = pulse.hits
      const root = Math.floor(Math.random() * 7)
      pressed.current = [root, root + 2, root + 4, root + 6].filter((i) => i < WHITE)
    }
    whiteKeys.current.forEach((m, i) => {
      if (!m) return
      const down = pressed.current.includes(i) ? pulse.v : 0
      m.position.y = 0.2 - down * 0.07
      m.rotation.x = down * 0.06
    })
    blackKeys.current.forEach((m) => {
      if (m) m.position.y = 0.29
    })
    padMats.forEach((mat, i) => {
      mat.emissiveIntensity = pressed.current.includes(i) ? pulse.v * 1.4 : 0
    })
    knobs.current.forEach((k, i) => {
      if (k) k.rotation.y = Math.sin(state.clock.elapsedTime * 0.6 + i * 2) * 1.2
    })
  })

  return (
    <group>
      <RoundedBox args={[3.4, 0.36, 1.55]} radius={0.14} smoothness={4} material={satin(C.shell)} />
      {/* key bed */}
      <RoundedBox args={[3.05, 0.1, 0.72]} radius={0.04} position={[0, 0.15, 0.36]} material={matte(C.graphite)} />
      {Array.from({ length: WHITE }, (_, i) => (
        <RoundedBox
          key={`w${i}`}
          ref={(m) => {
            whiteKeys.current[i] = m as unknown as THREE.Mesh
          }}
          args={[KEY_W, 0.12, 0.66]}
          radius={0.03}
          smoothness={2}
          position={[x0 + i * (KEY_W + GAP), 0.2, 0.38]}
          material={satin(C.white, { roughness: 0.25 })}
        />
      ))}
      {BLACK_AFTER.map((i, j) => (
        <RoundedBox
          key={`b${i}`}
          ref={(m) => {
            blackKeys.current[j] = m as unknown as THREE.Mesh
          }}
          args={[0.12, 0.12, 0.4]}
          radius={0.03}
          smoothness={2}
          position={[x0 + i * (KEY_W + GAP) + (KEY_W + GAP) / 2, 0.29, 0.25]}
          material={satin(C.ink, { roughness: 0.3 })}
        />
      ))}
      {/* pads */}
      {padMats.map((mat, i) => (
        <RoundedBox
          key={`p${i}`}
          args={[0.3, 0.09, 0.3]}
          radius={0.05}
          smoothness={2}
          position={[-1.42 + i * 0.37, 0.2, -0.36]}
          material={mat}
        />
      ))}
      {/* knobs */}
      {[0.85, 1.2].map((x, i) => (
        <group key={x} position={[x, 0.24, -0.36]}>
          <mesh
            ref={(m) => {
              knobs.current[i] = m
            }}
            material={satin(C.graphite)}
          >
            <cylinderGeometry args={[0.12, 0.13, 0.14, 20]} />
            <mesh position={[0, 0.075, 0.07]} material={matte(C.paper)}>
              <boxGeometry args={[0.03, 0.02, 0.1]} />
            </mesh>
          </mesh>
        </group>
      ))}
      {/* pitch wheel */}
      <mesh position={[1.5, 0.24, -0.36]} rotation={[0, 0, Math.PI / 2]} material={satin(C.accent)}>
        <cylinderGeometry args={[0.13, 0.13, 0.08, 20]} />
      </mesh>
    </group>
  )
}
