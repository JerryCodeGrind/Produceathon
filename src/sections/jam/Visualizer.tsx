import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { audio } from '../../audio'
import { usePulse } from '../../three/usePulse'
import Speaker from '../../three/instruments/Speaker'

const BARS = 40
const RADIUS = 2.3
const COLORS = ['#FF5B3A', '#FFD23F', '#B8F23A', '#3EE0B5', '#6CC6FF', '#7B5CFF', '#FF8AD8']

/** Ring of spectrum bars around a speaker that pumps with the kick. */
function SpectrumRing() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const group = useRef<THREE.Group>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const levels = useRef(new Float32Array(BARS))
  const kick = usePulse(['kick', 'bass'], 6)

  const colors = useMemo(() => {
    const arr = new Float32Array(BARS * 3)
    const c = new THREE.Color()
    for (let i = 0; i < BARS; i++) {
      const f = (i / BARS) * (COLORS.length - 1)
      const a = new THREE.Color(COLORS[Math.floor(f)])
      const b = new THREE.Color(COLORS[Math.min(COLORS.length - 1, Math.ceil(f))])
      c.copy(a).lerp(b, f % 1)
      c.toArray(arr, i * 3)
    }
    return arr
  }, [])

  useFrame((state, dt) => {
    const m = mesh.current
    if (!m) return
    const fft = audio.fft()
    const t = state.clock.elapsedTime
    for (let i = 0; i < BARS; i++) {
      // mirror the spectrum around the ring so it reads symmetrically
      const bin = i < BARS / 2 ? i : BARS - 1 - i
      let v: number
      if (fft) {
        const db = fft[1 + Math.floor(bin * 1.3)] ?? -120
        v = THREE.MathUtils.clamp((db + 95) / 75, 0, 1)
      } else v = 0
      v = Math.max(v, 0.08 + Math.sin(t * 1.5 + i * 0.5) * 0.04)
      levels.current[i] += (v - levels.current[i]) * Math.min(1, dt * 14)
      const h = 0.15 + levels.current[i] * 2.4
      const a = (i / BARS) * Math.PI * 2
      dummy.position.set(Math.cos(a) * RADIUS, h / 2 - 1.05, Math.sin(a) * RADIUS)
      dummy.rotation.set(0, -a, 0)
      dummy.scale.set(1, h, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
    if (group.current) {
      group.current.rotation.y += dt * 0.15
      group.current.scale.setScalar(1 + kick.v * 0.04)
    }
  })

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[undefined, undefined, BARS]}>
        <boxGeometry args={[0.16, 1, 0.16]}>
          <instancedBufferAttribute attach="attributes-color" args={[colors, 3]} />
        </boxGeometry>
        <meshStandardMaterial vertexColors roughness={0.35} emissive="#ffffff" emissiveIntensity={0.08} />
      </instancedMesh>
      <mesh position={[0, -1.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[RADIUS - 0.25, RADIUS + 0.25, 64]} />
        <meshBasicMaterial color="#2a2340" />
      </mesh>
    </group>
  )
}

/** Frames the ring for whatever shape the panel is, then drifts slowly. */
function AutoCamera() {
  const { camera, size } = useThree()
  useFrame((state) => {
    const aspect = size.width / size.height
    const d = aspect < 1.2 ? 8.6 / Math.max(0.55, aspect) : 8.2
    const t = state.clock.elapsedTime * 0.2
    camera.position.set(Math.sin(t) * d * 0.25, d * 0.5, Math.cos(t) * d)
    camera.lookAt(0, -0.2, 0)
  })
  return null
}

export default function Visualizer() {
  return (
    <>
      <color attach="background" args={['#14111d']} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={2} color="#fff1e0" />
      <pointLight position={[0, 1, 0]} intensity={14} color="#ff5b3a" distance={6} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} position={[0, 4, 3]} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={2} position={[-3, 1, 2]} scale={2} color="#ff8ad8" />
      </Environment>
      <AutoCamera />
      <SpectrumRing />
      <group position={[0, -0.25, 0]} scale={0.62}>
        <Speaker />
      </group>
    </>
  )
}
