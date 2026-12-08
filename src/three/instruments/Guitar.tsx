import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { chrome, matte, satin } from '../materials'
import { C } from './palette'

function bodyShape() {
  const s = new THREE.Shape()
  s.moveTo(0, -1.1)
  s.bezierCurveTo(0.98, -1.1, 1.05, -0.2, 0.62, 0.05)
  s.bezierCurveTo(0.46, 0.18, 0.86, 0.52, 0.66, 0.92)
  s.bezierCurveTo(0.5, 1.16, 0.26, 0.98, 0.2, 0.78)
  s.lineTo(-0.2, 0.78)
  s.bezierCurveTo(-0.3, 0.96, -0.56, 1.02, -0.64, 0.8)
  s.bezierCurveTo(-0.82, 0.48, -0.44, 0.2, -0.62, 0.05)
  s.bezierCurveTo(-1.05, -0.2, -0.98, -1.1, 0, -1.1)
  return s
}

function guardShape() {
  const s = new THREE.Shape()
  s.moveTo(-0.15, 0.62)
  s.bezierCurveTo(0.35, 0.62, 0.55, 0.3, 0.6, -0.05)
  s.bezierCurveTo(0.68, -0.55, 0.3, -0.85, -0.1, -0.8)
  s.bezierCurveTo(-0.55, -0.75, -0.62, -0.35, -0.5, -0.1)
  s.bezierCurveTo(-0.38, 0.15, -0.5, 0.6, -0.15, 0.62)
  return s
}

const STRINGS = [-0.075, -0.025, 0.025, 0.075]

/** A cute rounded electric guitar. Strings wobble whenever a pluck plays. */
export default function Guitar() {
  const pulse = usePulse(['pluck'], 2.2)
  const strings = useRef<(THREE.Mesh | null)[]>([])

  const [bodyGeo, guardGeo] = useMemo(() => {
    const body = new THREE.ExtrudeGeometry(bodyShape(), {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.08,
      bevelSegments: 5,
      curveSegments: 32,
    })
    body.translate(0, 0, -0.15)
    const guard = new THREE.ExtrudeGeometry(guardShape(), {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 24,
    })
    return [body, guard]
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    strings.current.forEach((m, i) => {
      if (!m) return
      const wob = Math.sin(t * 95 + i * 1.7) * pulse.v * 0.025
      m.position.x = STRINGS[i] + wob
      m.scale.x = m.scale.z = 1 + pulse.v * 1.5
    })
  })

  return (
    <group>
      <mesh geometry={bodyGeo} material={satin(C.accent, { roughness: 0.42 })} />
      <mesh geometry={guardGeo} position={[0.05, -0.05, 0.25]} material={satin(C.paper, { roughness: 0.3 })} />
      {/* neck + fretboard + frets */}
      <RoundedBox args={[0.3, 2.3, 0.14]} radius={0.05} position={[0, 1.85, 0.11]} material={satin(C.wood)} />
      <RoundedBox args={[0.27, 2.1, 0.03]} radius={0.01} position={[0, 1.95, 0.195]} material={matte(C.woodDark)} />
      {[1.1, 1.35, 1.6, 1.85, 2.1, 2.35, 2.6].map((y) => (
        <mesh key={y} position={[0, y, 0.215]} material={chrome()}>
          <boxGeometry args={[0.27, 0.015, 0.012]} />
        </mesh>
      ))}
      {[1.48, 1.98, 2.48].map((y) => (
        <mesh key={`dot${y}`} position={[0, y, 0.213]} rotation={[Math.PI / 2, 0, 0]} material={matte(C.paper)}>
          <cylinderGeometry args={[0.03, 0.03, 0.01, 12]} />
        </mesh>
      ))}
      {/* headstock + pegs */}
      <RoundedBox args={[0.5, 0.62, 0.12]} radius={0.06} position={[0, 3.25, 0.1]} material={satin(C.shell)} />
      {[-1, 1].flatMap((side) =>
        [3.1, 3.35].map((y) => (
          <mesh
            key={`${side}${y}`}
            position={[side * 0.32, y, 0.1]}
            rotation={[0, 0, Math.PI / 2]}
            material={chrome()}
          >
            <cylinderGeometry args={[0.04, 0.04, 0.16, 10]} />
          </mesh>
        )),
      )}
      {/* pickups, bridge, knobs */}
      {[0.3, -0.15].map((y) => (
        <RoundedBox key={y} args={[0.46, 0.13, 0.06]} radius={0.025} position={[0, y, 0.29]} material={satin(C.graphite)} />
      ))}
      <RoundedBox args={[0.42, 0.11, 0.07]} radius={0.025} position={[0, -0.62, 0.29]} material={chrome()} />
      {[
        [0.55, -0.55],
        [0.72, -0.25],
      ].map(([x, y]) => (
        <mesh key={x} position={[x, y, 0.3]} rotation={[Math.PI / 2, 0, 0]} material={satin(C.shell)}>
          <cylinderGeometry args={[0.08, 0.09, 0.08, 18]} />
        </mesh>
      ))}
      {/* strings */}
      {STRINGS.map((x, i) => (
        <mesh
          key={x}
          ref={(m) => {
            strings.current[i] = m
          }}
          position={[x, 1.32, 0.33]}
          material={chrome('#fff7e0')}
        >
          <cylinderGeometry args={[0.009, 0.009, 3.9, 6]} />
        </mesh>
      ))}
    </group>
  )
}
