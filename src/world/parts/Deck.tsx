import { useRef, type RefObject } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import Record from './Record'
import { metal, satin } from '../../three/materials'
import { audio } from '../../audio'
import { VIOLET } from '../frame'

/** Where the record sits on the plinth, and where the tonearm pivots. */
export const PLATTER: [number, number, number] = [-0.45, 0.31, 0]
const PIVOT: [number, number, number] = [1.6, 0.18, -1.25]

/** Tonearm angles: parked beside the record, at the first groove, and at the last. */
export const ARM_REST = 0
export const ARM_START = -0.42
export const ARM_END = -0.72

type Handlers = {
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void
  onPointerUp?: (e: ThreeEvent<PointerEvent>) => void
  onPointerMove?: (e: ThreeEvent<PointerEvent>) => void
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void
}

type Props = {
  light?: boolean
  title: string
  sub: string
  labelColor: string
  labelInk: string
  record: RefObject<THREE.Group | null>
  arm: RefObject<THREE.Group | null>
  on: boolean
  onButton?: () => void
  recordHandlers?: Handlers
  meter?: boolean
}

/** A small level meter on the plinth that reads the live mix. */
function Meter() {
  const bars = useRef<(THREE.Mesh | null)[]>([])
  useFrame(() => {
    const fft = audio.fft()
    bars.current.forEach((m, i) => {
      if (!m) return
      const db = fft ? fft[2 + i * 3] : -Infinity
      const v = Number.isFinite(db) ? Math.min(1, Math.max(0.04, (db + 90) / 70)) : 0.04
      m.scale.y += (v - m.scale.y) * 0.35
      m.position.y = 0.2 + m.scale.y * 0.12
    })
  })
  return (
    <group position={[1.35, 0, 1.15]}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} ref={(m) => void (bars.current[i] = m)} position={[i * 0.11, 0.2, 0]} material={satin(i > 5 ? VIOLET : '#ECEBE6', { emissive: i > 5 ? VIOLET : '#ECEBE6', emissiveIntensity: 0.35 })}>
          <boxGeometry args={[0.07, 0.24, 0.07]} />
        </mesh>
      ))}
    </group>
  )
}

/** A turntable: plinth, platter, record, tonearm and a start/stop button. */
export default function Deck({ light, title, sub, labelColor, labelInk, record, arm, on, onButton, recordHandlers, meter }: Props) {
  const body = light ? satin('#ECEAE5', { roughness: 0.45 }) : satin('#1B1B1E', { roughness: 0.5 })
  const plate = light ? satin('#F7F6F3', { roughness: 0.4 }) : satin('#232327', { roughness: 0.45 })
  return (
    <group>
      <RoundedBox args={[4.6, 0.34, 3.5]} radius={0.1} smoothness={4} material={body} />
      <RoundedBox args={[4.5, 0.02, 3.4]} radius={0.05} position={[0, 0.18, 0]} material={plate} />

      {/* platter and record */}
      <mesh position={[PLATTER[0], 0.24, PLATTER[2]]} material={metal('#B9BBC0', 0.3)}>
        <cylinderGeometry args={[1.68, 1.72, 0.1, 96]} />
      </mesh>
      <group position={PLATTER} {...recordHandlers}>
        <Record ref={record} title={title} sub={sub} color={labelColor} ink={labelInk} />
      </group>
      <mesh position={[PLATTER[0], 0.36, PLATTER[2]]} material={metal('#D6D8DC', 0.25)}>
        <cylinderGeometry args={[0.035, 0.035, 0.1, 16]} />
      </mesh>

      {/* tonearm */}
      <group position={PIVOT}>
        <mesh material={metal('#C9CBCF', 0.3)} position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.24, 0.26, 0.14, 32]} />
        </mesh>
        <group ref={arm}>
          <mesh material={metal('#D6D8DC', 0.25)} position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.22, 20]} />
          </mesh>
          <mesh material={metal('#D6D8DC', 0.22)} position={[0, 0.3, 1.1]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.032, 0.032, 2.3, 12]} />
          </mesh>
          <mesh material={satin('#1A1A1C')} position={[0, 0.3, -0.42]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.13, 0.13, 0.26, 24]} />
          </mesh>
          <mesh material={satin(light ? '#2B2B2E' : '#3A3A3E')} position={[0, 0.26, 2.32]}>
            <boxGeometry args={[0.2, 0.06, 0.34]} />
          </mesh>
          <mesh material={satin(VIOLET, { emissive: VIOLET, emissiveIntensity: 0.4 })} position={[0, 0.3, 2.45]}>
            <boxGeometry args={[0.08, 0.03, 0.08]} />
          </mesh>
        </group>
      </group>

      {/* start / stop */}
      <group
        position={[-1.95, 0.2, 1.38]}
        onClick={(e) => {
          e.stopPropagation()
          onButton?.()
        }}
        onPointerOver={() => onButton && (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <mesh material={metal('#C9CBCF', 0.35)}>
          <cylinderGeometry args={[0.2, 0.2, 0.06, 32]} />
        </mesh>
        <mesh position={[0.36, 0.02, 0]} material={satin(on ? VIOLET : light ? '#C9C6BF' : '#3A3A3E', { emissive: on ? VIOLET : '#000000', emissiveIntensity: on ? 1.6 : 0 })}>
          <sphereGeometry args={[0.045, 16, 12]} />
        </mesh>
      </group>

      {meter && <Meter />}
    </group>
  )
}
