import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import MouseParallax from '../three/MouseParallax'
import { useVinylTexture } from '../three/instruments/Vinyl'
import { chrome, matte, toy } from '../three/materials'
import { C } from '../three/instruments/palette'
import { useJam } from '../store/jam'

type Props = { index: number; count: number; color: string; title: string }

const PIVOT: [number, number, number] = [1.78, 0.42, -1.2]

function Record({ color, title, index }: { color: string; title: string; index: number }) {
  const disc = useRef<THREE.Group>(null)
  const tex = useVinylTexture(color, `TRACK 0${index + 1}`, title.toUpperCase().slice(0, 26))
  const speed = useRef(0)
  useFrame((_, dt) => {
    const target = useJam.getState().playing ? 3.49 : 1.6
    speed.current += (target - speed.current) * Math.min(1, dt * 2)
    if (disc.current) disc.current.rotation.y -= speed.current * dt
  })
  return (
    <group ref={disc} position={[-0.25, 0.37, 0]}>
      <mesh>
        <cylinderGeometry args={[1.42, 1.42, 0.04, 64, 1, true]} />
        <meshStandardMaterial color="#16121f" roughness={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.021, 0]}>
        <circleGeometry args={[1.42, 64]} />
        <meshPhysicalMaterial map={tex} roughness={0.3} clearcoat={1} clearcoatRoughness={0.15} />
      </mesh>
    </group>
  )
}

function Tonearm({ index, count }: { index: number; count: number }) {
  const arm = useRef<THREE.Group>(null)
  // outer groove → inner groove as the tracklist advances
  const target = -(0.45 + (index / Math.max(1, count - 1)) * 0.29)
  useFrame((state, dt) => {
    if (!arm.current) return
    arm.current.rotation.y += (target - arm.current.rotation.y) * Math.min(1, dt * 3)
    arm.current.rotation.z = Math.sin(state.clock.elapsedTime * 7) * 0.002
  })
  return (
    <group position={PIVOT}>
      {/* pivot base */}
      <mesh position={[0, -0.05, 0]} material={chrome()}>
        <cylinderGeometry args={[0.24, 0.28, 0.18, 32]} />
      </mesh>
      <group ref={arm} rotation={[0, -0.1, 0]}>
        <mesh position={[0, 0.14, 0]} material={toy(C.tomato)}>
          <sphereGeometry args={[0.13, 24, 16]} />
        </mesh>
        {/* counterweight */}
        <mesh position={[0, 0.16, -0.5]} rotation={[Math.PI / 2, 0, 0]} material={toy(C.ink)}>
          <cylinderGeometry args={[0.13, 0.13, 0.26, 24]} />
        </mesh>
        {/* arm tube */}
        <mesh position={[0, 0.16, 1.05]} rotation={[Math.PI / 2, 0, 0]} material={chrome()}>
          <cylinderGeometry args={[0.035, 0.035, 2.2, 12]} />
        </mesh>
        {/* headshell */}
        <group position={[-0.06, 0.1, 2.18]} rotation={[0, 0.4, 0]}>
          <RoundedBox args={[0.2, 0.08, 0.38]} radius={0.03} material={toy(C.butter)} />
          <mesh position={[0, -0.07, 0.08]} material={matte(C.inkDeep)}>
            <boxGeometry args={[0.1, 0.08, 0.1]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

/** The turntable that plays "Side A" in the About section. */
export default function TurntableScene({ index, count, color, title }: Props) {
  return (
    <>
      <ambientLight intensity={0.7} color="#fff3e6" />
      <directionalLight position={[3, 6, 4]} intensity={2.4} color="#fff7ec" />
      <directionalLight position={[-5, 2, -3]} intensity={1.2} color="#ff8ad8" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.5} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
        <Lightformer form="ring" intensity={2} position={[-4, 2, 3]} scale={3} color="#ffd23f" />
        <Lightformer form="rect" intensity={1.5} position={[4, 1, -3]} scale={[4, 2, 1]} color="#ff5b3a" />
      </Environment>
      <MouseParallax strength={0.45} dampingFactor={0.05} target={[0, 0, 0]} />

      <group rotation={[0, -0.18, 0]} position={[0, -0.2, 0]}>
        {/* plinth */}
        <RoundedBox args={[4.4, 0.42, 3.5]} radius={0.16} smoothness={4} material={toy(C.cream, { roughness: 0.45 })} />
        <RoundedBox args={[4.2, 0.06, 3.3]} radius={0.05} position={[0, 0.22, 0]} material={toy(C.ink, { roughness: 0.5 })} />
        {/* platter */}
        <mesh position={[-0.25, 0.3, 0]} material={chrome('#c9c4d6')}>
          <cylinderGeometry args={[1.5, 1.5, 0.1, 64]} />
        </mesh>
        <Record color={color} title={title} index={index} />
        <mesh position={[-0.25, 0.42, 0]} material={chrome()}>
          <cylinderGeometry args={[0.03, 0.03, 0.12, 12]} />
        </mesh>
        <Tonearm index={index} count={count} />
        {/* controls */}
        {[
          [-1.75, C.tomato],
          [-1.35, C.butter],
        ].map(([x, c]) => (
          <RoundedBox
            key={x as number}
            args={[0.3, 0.1, 0.22]}
            radius={0.04}
            position={[x as number, 0.29, 1.4]}
            material={toy(c as string)}
          />
        ))}
        <mesh position={[1.75, 0.31, 1.3]} material={toy(C.mint)}>
          <cylinderGeometry args={[0.2, 0.22, 0.14, 24]} />
        </mesh>
        <RoundedBox args={[0.12, 0.06, 0.9]} radius={0.02} position={[1.85, 0.27, 0.2]} material={matte(C.inkDeep)} />
        <RoundedBox args={[0.22, 0.12, 0.14]} radius={0.03} position={[1.85, 0.32, 0.35]} material={toy(C.bubble)} />
        <mesh position={[1.2, 0.3, 1.45]} material={toy(C.lime, { emissive: C.lime, emissiveIntensity: 1 })}>
          <sphereGeometry args={[0.05, 12, 12]} />
        </mesh>
        {/* feet */}
        {[
          [-1.9, -1.5],
          [1.9, -1.5],
          [-1.9, 1.5],
          [1.9, 1.5],
        ].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, -0.28, z]} material={matte(C.inkDeep)}>
            <cylinderGeometry args={[0.2, 0.24, 0.16, 20]} />
          </mesh>
        ))}
      </group>
      <ContactShadows position={[0, -0.6, 0]} opacity={0.35} scale={10} blur={2.6} far={2} frames={1} color="#17122b" />
    </>
  )
}
