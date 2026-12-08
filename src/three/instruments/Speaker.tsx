import { useRef, type Ref } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { chrome, matte, satin } from '../materials'
import { C } from './palette'

function Cone({ radius, coneRef }: { radius: number; coneRef?: Ref<THREE.Group> }) {
  return (
    <group>
      <mesh material={chrome()}>
        <torusGeometry args={[radius * 1.05, radius * 0.08, 12, 40]} />
      </mesh>
      <mesh material={matte(C.ink, 0.9)}>
        <torusGeometry args={[radius * 0.9, radius * 0.1, 12, 40]} />
      </mesh>
      <group ref={coneRef}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.08]} material={matte(C.graphite, 0.7)}>
          <cylinderGeometry args={[radius * 0.25, radius * 0.86, radius * 0.35, 36, 1, true]} />
        </mesh>
        <mesh position={[0, 0, -0.04]} scale={[1, 1, 0.55]} material={satin(C.accent)}>
          <sphereGeometry args={[radius * 0.28, 24, 16]} />
        </mesh>
      </group>
    </group>
  )
}

/** A tall studio monitor. The woofer pumps on every kick and 808. */
export default function Speaker() {
  const pulse = usePulse(['kick', 'bass'], 8)
  const woofer = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)

  useFrame(() => {
    if (woofer.current) woofer.current.position.z = pulse.v * 0.16
    if (body.current) body.current.scale.set(1 + pulse.v * 0.02, 1 - pulse.v * 0.015, 1)
  })

  return (
    <group ref={body}>
      <RoundedBox args={[1.4, 2.1, 1.1]} radius={0.16} smoothness={4} material={satin(C.shell)} />
      <RoundedBox args={[1.2, 1.9, 0.05]} radius={0.08} position={[0, 0, 0.54]} material={satin(C.graphite, { roughness: 0.7 })} />
      <group position={[0, -0.38, 0.58]}>
        <Cone radius={0.46} coneRef={woofer} />
      </group>
      <group position={[0, 0.58, 0.58]}>
        <Cone radius={0.22} />
      </group>
      <mesh position={[0.42, 0.86, 0.58]} material={satin(C.accent, { emissive: C.accent, emissiveIntensity: 0.8 })}>
        <sphereGeometry args={[0.045, 12, 12]} />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[x, -1.12, 0]} material={matte(C.ink)}>
          <cylinderGeometry args={[0.12, 0.14, 0.12, 16]} />
        </mesh>
      ))}
    </group>
  )
}
