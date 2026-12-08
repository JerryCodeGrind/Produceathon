import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { usePulse } from './usePulse'

type Vec3 = [number, number, number]

type Props = {
  position: Vec3
  rotation?: Vec3
  scale?: number
  /** sounds that make the whole instrument bounce */
  reactTo?: string[]
  /** float personality */
  seed?: number
  floatAmp?: number
  onPlay?: (e: ThreeEvent<MouseEvent>) => void
  label?: string
  children: ReactNode
}

/**
 * Wraps an instrument with: idle floating, hover grow, squash-and-stretch on
 * click, a little bounce on its sounds, and a ring burst when you play it.
 */
export default function InstrumentRig({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  reactTo = [],
  seed = 0,
  floatAmp = 0.14,
  onPlay,
  label,
  children,
}: Props) {
  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)
  const pulse = usePulse(reactTo, 7)
  const s = useRef({ scale: 0, sv: 0, squash: 0, qv: 0, wobble: 0, wv: 0, ring: 1 })
  const ringMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }),
    [],
  )

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime + seed * 7.3
    const st = s.current
    const o = outer.current
    const i = inner.current
    if (!o || !i) return

    o.position.set(
      position[0] + Math.sin(t * 0.31) * floatAmp * 0.5,
      position[1] + Math.sin(t * 0.83) * floatAmp,
      position[2],
    )
    o.rotation.set(
      rotation[0] + Math.sin(t * 0.47) * 0.07,
      rotation[1] + Math.sin(t * 0.36) * 0.14,
      rotation[2] + Math.cos(t * 0.41) * 0.06 + st.wobble,
    )

    // staggered intro: each instrument pops in a beat after the previous one
    if (state.clock.elapsedTime < 0.25 + seed * 0.09) {
      i.scale.setScalar(0.001)
      return
    }

    // springs: overall scale (hover + intro pop), squash, wobble
    const target = (hovered ? 1.12 : 1) + pulse.v * 0.05
    st.sv += ((target - st.scale) * 170 - st.sv * 13) * dt
    st.scale += st.sv * dt
    st.qv += (-st.squash * 260 - st.qv * 11) * dt
    st.squash += st.qv * dt
    st.wv += (-st.wobble * 120 - st.wv * 7) * dt
    st.wobble += st.wv * dt
    const sq = st.squash
    i.scale.set(scale * st.scale * (1 + sq * 0.5), scale * st.scale * (1 - sq), scale * st.scale * (1 + sq * 0.5))

    if (ring.current) {
      st.ring = Math.min(1.2, st.ring + dt * 1.6)
      ring.current.scale.setScalar(scale * (1 + st.ring * 3.2))
      ringMat.opacity = Math.max(0, 0.7 * (1 - st.ring))
      ring.current.quaternion.copy(state.camera.quaternion)
    }
  })

  const play = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const st = s.current
    st.qv += 5.5
    st.wv += (Math.random() > 0.5 ? 1 : -1) * 3.2
    st.ring = 0
    onPlay?.(e)
  }

  return (
    <group ref={outer}>
      <group
        ref={inner}
        scale={0.001}
        onClick={play}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = ''
        }}
        name={label}
      >
        {children}
      </group>
      <mesh ref={ring} material={ringMat} raycast={() => null}>
        <ringGeometry args={[0.9, 1, 64]} />
      </mesh>
    </group>
  )
}
