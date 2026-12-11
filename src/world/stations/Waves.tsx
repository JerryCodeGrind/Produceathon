import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../../audio'
import { usePulse } from '../../three/usePulse'
import { fromUi, useSide } from '../frame'
import type { StationProps } from '../World'

const COLS = 18
const ROWS = 10
const GAP = 0.28

const low = new THREE.Color('#D3CCEE')
const high = new THREE.Color('#6A4CFF')
const tmpC = new THREE.Color()
const m4 = new THREE.Matrix4()
const pos = new THREE.Vector3()
const quat = new THREE.Quaternion()
const scl = new THREE.Vector3()
const local = new THREE.Vector3()

type Ripple = { x: number; z: number; t: number }

/**
 * About: a field of equaliser bars rolling like the sea. They swell under the
 * mouse, ripple where you click, and kick with the beat.
 */
export default function Waves({ near }: StationProps) {
  const side = useSide(0.5)
  const mesh = useRef<THREE.InstancedMesh>(null)
  const group = useRef<THREE.Group>(null)
  const hover = useRef<THREE.Vector3 | null>(null)
  const ripples = useRef<Ripple[]>([])
  const kick = usePulse(['kick', 'bass'], 4)
  const heights = useMemo(() => new Float32Array(COLS * ROWS), [])

  useEffect(() => {
    const m = mesh.current
    if (!m) return
    for (let i = 0; i < COLS * ROWS; i++) m.setColorAt(i, low)
    m.instanceColor!.needsUpdate = true
  }, [])

  useFrame((state) => {
    const m = mesh.current
    if (!m || !near) return
    const t = state.clock.elapsedTime
    const fft = audio.fft()
    const now = performance.now()
    ripples.current = ripples.current.filter((r) => now - r.t < 2600)
    for (let c = 0; c < COLS; c++) {
      const band = fft ? fft[1 + Math.floor((c / COLS) * 40)] : -Infinity
      const level = Number.isFinite(band) ? Math.max(0, (band + 80) / 70) : 0
      for (let r = 0; r < ROWS; r++) {
        const i = c * ROWS + r
        const x = (c - (COLS - 1) / 2) * GAP
        const z = (r - (ROWS - 1) / 2) * GAP
        let h = 0.15 + 0.55 * (0.5 + 0.5 * Math.sin(x * 1.2 + t * 1.3) * Math.cos(z * 1.4 - t * 0.9))
        h += level * 0.9 * (1 - r / ROWS) + kick.v * 0.25
        if (hover.current) {
          const d = Math.hypot(x - hover.current.x, z - hover.current.z)
          h += Math.exp(-d * d * 1.6) * 1.1
        }
        for (const rp of ripples.current) {
          const age = (now - rp.t) / 1000
          const d = Math.hypot(x - rp.x, z - rp.z)
          h += Math.exp(-((d - age * 3) ** 2) * 5) * 0.9 * (1 - age / 2.6)
        }
        heights[i] += (h - heights[i]) * 0.25
        const hh = heights[i]
        pos.set(x, hh / 2, z)
        scl.set(1, hh, 1)
        m4.compose(pos, quat, scl)
        m.setMatrixAt(i, m4)
        m.setColorAt(i, tmpC.copy(low).lerp(high, Math.min(1, Math.max(0, (hh - 0.3) / 0.8))))
      }
    }
    m.instanceMatrix.needsUpdate = true
    m.instanceColor!.needsUpdate = true
    if (group.current) {
      group.current.rotation.y += (-0.35 * side.dir + state.pointer.x * 0.1 - group.current.rotation.y) * 0.04
    }
  })

  const toLocal = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    local.copy(e.point)
    mesh.current?.worldToLocal(local)
    return local
  }

  return (
    <group ref={group} position={[side.x, side.y - 0.4, 0]} rotation={[0.6, -0.35 * side.dir, 0]} scale={side.s * 0.9}>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, COLS * ROWS]}
        onPointerMove={(e) => {
          if (fromUi(e)) return
          const p = toLocal(e)
          hover.current = (hover.current ?? new THREE.Vector3()).set(p.x, 0, p.z)
        }}
        onPointerOut={() => (hover.current = null)}
        onClick={(e) => {
          if (fromUi(e)) return
          const p = toLocal(e)
          ripples.current.push({ x: p.x, z: p.z, t: performance.now() })
          const notes = ['pluck', 'chord', 'lead']
          audio.play(notes[Math.floor(Math.random() * notes.length)], 0.7)
        }}
      >
        <boxGeometry args={[GAP * 0.72, 1, GAP * 0.72]} />
        <meshPhysicalMaterial roughness={0.45} clearcoat={0.3} />
      </instancedMesh>
      {/* the bars sit on a thin plate */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[COLS * GAP + 0.3, 0.04, ROWS * GAP + 0.3]} />
        <meshStandardMaterial color="#E7E4EE" roughness={0.8} />
      </mesh>
    </group>
  )
}
