import { useMemo } from 'react'
import * as THREE from 'three'
import { toy } from '../materials'

/** An extruded eighth note (♪) or beamed pair (♫). */
export default function Note({ color, beamed = false }: { color: string; beamed?: boolean }) {
  const flag = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.bezierCurveTo(0.05, -0.25, 0.45, -0.3, 0.4, -0.75)
    s.bezierCurveTo(0.55, -0.35, 0.25, -0.2, 0.1, -0.22)
    s.lineTo(0.1, 0)
    s.closePath()
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 3,
      curveSegments: 16,
    })
  }, [])

  const mat = toy(color)
  const head = (x: number) => (
    <mesh position={[x, 0, 0]} rotation={[0, 0, 0.45]} scale={[1.3, 0.95, 0.7]} material={mat}>
      <sphereGeometry args={[0.22, 24, 16]} />
    </mesh>
  )
  const stem = (x: number) => (
    <mesh position={[x + 0.24, 0.62, 0]} material={mat}>
      <cylinderGeometry args={[0.04, 0.04, 1.25, 10]} />
    </mesh>
  )

  if (beamed) {
    return (
      <group>
        {head(0)}
        {head(0.7)}
        {stem(0)}
        {stem(0.7)}
        <mesh position={[0.59, 1.22, 0]} rotation={[0, 0, 0.12]} material={mat}>
          <boxGeometry args={[0.8, 0.14, 0.12]} />
        </mesh>
      </group>
    )
  }
  return (
    <group>
      {head(0)}
      {stem(0)}
      <mesh geometry={flag} position={[0.2, 1.24, -0.04]} material={mat} />
    </group>
  )
}
