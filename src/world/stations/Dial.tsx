import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useCanvasTexture } from '../../three/useCanvasTexture'
import { formatTime } from '../../data/schedule'
import { audio } from '../../audio'
import { useWorld } from '../store'
import { fromUi, setPointing, useSide, VIOLET } from '../frame'
import type { StationProps } from '../World'

const R = 1.6
const TAU = Math.PI * 2
/** clock angle (radians, counter-clockwise from +x) of an hour on a 24-hour face with 00 at the top */
const angleOf = (h: number) => Math.PI / 2 - ((h % 24) / 24) * TAU
const local = new THREE.Vector3()

function Face() {
  return useCanvasTexture(1024, 1024, (ctx, w) => {
    const c = w / 2
    ctx.fillStyle = '#FBFBF9'
    ctx.beginPath()
    ctx.arc(c, c, c, 0, TAU)
    ctx.fill()
    for (let i = 0; i < 96; i++) {
      const hour = i / 4
      const a = (hour / 24) * TAU - Math.PI / 2
      const major = i % 24 === 0
      const mid = i % 4 === 0
      const r0 = c * (major ? 0.8 : mid ? 0.84 : 0.88)
      ctx.strokeStyle = major ? '#141414' : mid ? 'rgba(20,20,20,0.6)' : 'rgba(20,20,20,0.22)'
      ctx.lineWidth = major ? 7 : mid ? 4 : 2
      ctx.beginPath()
      ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0)
      ctx.lineTo(c + Math.cos(a) * c * 0.93, c + Math.sin(a) * c * 0.93)
      ctx.stroke()
      if (mid) {
        ctx.fillStyle = major ? '#141414' : 'rgba(20,20,20,0.5)'
        ctx.font = `${major ? 600 : 500} ${major ? 54 : 30}px "Geist Mono Variable", monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const rl = c * (major ? 0.66 : 0.72)
        ctx.fillText(String(hour).padStart(2, '0'), c + Math.cos(a) * rl, c + Math.sin(a) * rl)
      }
    }
  })
}

/** The day and time in the middle of the dial. */
function useCentre(label: string, sub: string) {
  return useCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#6A4CFF'
      ctx.font = '600 96px "Geist Variable", sans-serif'
      ctx.fillText(label, w / 2, h * 0.4)
      ctx.fillStyle = 'rgba(20,20,20,0.55)'
      ctx.font = '500 38px "Geist Mono Variable", monospace'
      ctx.fillText(sub, w / 2, h * 0.8)
    },
    [label, sub],
  )
}

/**
 * Schedule: a 24-hour dial. The violet arc shows whatever you're hovering in
 * the agenda; click the face to jump the agenda to that time.
 */
export default function Dial({ near }: StationProps) {
  const side = useSide(0.42)
  const focus = useWorld((s) => s.focus)
  const pick = useWorld((s) => s.pick)
  const face = Face()
  const day = focus ? (focus.start >= 24 ? 'SUN' : 'SAT') : 'SAT–SUN'
  const sub = focus ? `${formatTime(focus.start).slice(4)} – ${formatTime(focus.end).slice(4)}` : '24 hours'
  const centre = useCentre(day, sub)

  const root = useRef<THREE.Group>(null)
  const hand = useRef<THREE.Group>(null)
  const arc = useRef<THREE.Mesh>(null)
  const ghost = useRef<THREE.Mesh>(null)
  const anim = useRef({ hand: 0, start: 0, len: 0, built: '' })
  const hover = useRef<number | null>(null)

  const arcMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: VIOLET, emissive: VIOLET, emissiveIntensity: 0.5, roughness: 0.35 }),
    [],
  )
  useEffect(() => () => arcMat.dispose(), [arcMat])

  useFrame((state, rawDt) => {
    if (!near) return
    const dt = Math.min(rawDt, 1 / 30)
    const k = 1 - Math.exp(-dt * 6)
    const t = state.clock.elapsedTime
    const a = anim.current

    // the hand points at the focused item, or ticks slowly round when idle
    const handHour = focus ? focus.start % 24 : (t * 0.4 + 10) % 24
    let diff = handHour - a.hand
    diff -= Math.round(diff / 24) * 24
    a.hand = (a.hand + diff * (focus ? k : 1) + 24) % 24
    if (hand.current) hand.current.rotation.z = -(a.hand / 24) * TAU

    // the arc eases between items; rebuild its geometry only when it moved
    const wantStart = focus ? focus.start % 24 : a.start
    const wantLen = focus ? Math.max(0.25, focus.end - focus.start) : 0
    let ds = wantStart - a.start
    ds -= Math.round(ds / 24) * 24
    a.start = (a.start + ds * k + 24) % 24
    a.len += (wantLen - a.len) * k
    const key = `${a.start.toFixed(2)}:${a.len.toFixed(2)}`
    if (arc.current && key !== a.built) {
      a.built = key
      arc.current.visible = a.len > 0.05
      if (arc.current.visible) {
        arc.current.geometry.dispose()
        arc.current.geometry = new THREE.TorusGeometry(R * 1.04, 0.06, 10, 72, (Math.min(a.len, 24) / 24) * TAU)
        arc.current.rotation.z = angleOf(a.start + Math.min(a.len, 24))
      }
    }

    if (ghost.current) {
      ghost.current.visible = hover.current !== null
      if (hover.current !== null) {
        const ang = angleOf(hover.current)
        ghost.current.position.set(Math.cos(ang) * R * 1.04, Math.sin(ang) * R * 1.04, 0.12)
      }
    }

    if (root.current) {
      root.current.rotation.y += (-0.32 * side.dir + state.pointer.x * 0.2 - root.current.rotation.y) * k * 0.5
      root.current.rotation.x += (0.12 - state.pointer.y * 0.15 - root.current.rotation.x) * k * 0.5
      root.current.position.y = side.y + Math.sin(t * 0.7) * 0.06
    }
  })

  const hourAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    local.copy(e.point)
    e.object.worldToLocal(local)
    const a = Math.atan2(local.x, local.y)
    return ((((a / TAU) * 24) % 24) + 24) % 24
  }

  return (
    <group ref={root} position={[side.x, side.y, 0]} scale={side.s * (side.portrait ? 0.95 : 1.05)}>
      {/* body */}
      <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[R * 1.12, R * 1.16, 0.24, 96]} />
        <meshPhysicalMaterial color="#E8E6E1" roughness={0.45} clearcoat={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.0]}>
        <torusGeometry args={[R * 1.1, 0.05, 16, 120]} />
        <meshStandardMaterial color="#D9D6D0" roughness={0.25} metalness={0.7} />
      </mesh>
      {/* face */}
      <mesh
        position={[0, 0, 0.01]}
        onPointerMove={(e) => {
          if (fromUi(e)) return
          hover.current = hourAt(e)
          setPointing(true)
        }}
        onPointerOut={() => {
          hover.current = null
          setPointing(false)
        }}
        onClick={(e) => {
          if (fromUi(e)) return
          const h = hourAt(e)
          const dayOffset = focus && focus.start >= 24 ? 24 : 0
          // nothing happens before 9am on Saturday, so early hours mean Sunday morning
          pick(dayOffset === 0 && h < 9 ? 24 + h : dayOffset + h)
          audio.play('pluck', 0.5)
        }}
      >
        <circleGeometry args={[R, 96]} />
        <meshStandardMaterial map={face} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.52, 0.03]}>
        <planeGeometry args={[1.1, 0.55]} />
        <meshBasicMaterial map={centre} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      {/* focused stretch of the schedule */}
      <mesh ref={arc} material={arcMat} position={[0, 0, 0.06]} visible={false}>
        <torusGeometry args={[R * 1.04, 0.06, 10, 72, 0.01]} />
      </mesh>
      <mesh ref={ghost} visible={false}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshBasicMaterial color={VIOLET} toneMapped={false} />
      </mesh>
      {/* hand */}
      <group ref={hand} position={[0, 0, 0.1]}>
        <RoundedBox args={[0.07, R * 0.78, 0.04]} radius={0.02} position={[0, R * 0.36, 0]}>
          <meshStandardMaterial color="#141414" roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, R * 0.76, 0.01]}>
          <circleGeometry args={[0.07, 24]} />
          <meshBasicMaterial color={VIOLET} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.06, 32]} />
        <meshStandardMaterial color={VIOLET} roughness={0.3} metalness={0.3} />
      </mesh>
    </group>
  )
}
