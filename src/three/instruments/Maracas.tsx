import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { toy } from '../materials'
import { C } from './palette'

function Maraca({ color, band }: { color: string; band: string }) {
  return (
    <group>
      <mesh scale={[1, 1.22, 1]} position={[0, 0.55, 0]} material={toy(color)}>
        <sphereGeometry args={[0.42, 32, 24]} />
      </mesh>
      {[0.42, 0.62].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toy(band)}>
          <torusGeometry args={[y === 0.42 ? 0.395 : 0.4, 0.04, 10, 40]} />
        </mesh>
      ))}
      <mesh position={[0, -0.25, 0]} material={toy(C.wood)}>
        <cylinderGeometry args={[0.07, 0.1, 0.9, 12]} />
      </mesh>
    </group>
  )
}

/** Pair of maracas that shake on shakers + cowbells. */
export default function Maracas() {
  const pulse = usePulse(['shaker', 'cowbell'], 6)
  const a = useRef<THREE.Group>(null)
  const b = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const shake = Math.sin(t * 40) * pulse.v * 0.25
    if (a.current) a.current.rotation.z = 0.45 + shake
    if (b.current) b.current.rotation.z = -0.45 - shake
  })

  return (
    <group>
      <group ref={a} position={[-0.35, 0, 0]}>
        <Maraca color={C.butter} band={C.tomato} />
      </group>
      <group ref={b} position={[0.35, 0, 0.1]}>
        <Maraca color={C.tomato} band={C.butter} />
      </group>
    </group>
  )
}
