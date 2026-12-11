import { useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import Diorama from '../parts/Diorama'
import { ZONES } from '../../data/venue'
import { useWorld } from '../store'
import { fromUi, setGrabbing, setPointing, useSide, VIOLET } from '../frame'
import { audio } from '../../audio'
import type { StationProps } from '../World'

const TILT = 0.58
const YAW = -0.62
const CENTRE = new THREE.Vector3(0, 0.6, 0)
const euler = new THREE.Euler()
const q = new THREE.Quaternion()
const v = new THREE.Vector3()

/** A floating violet pin over each zone of the floor. Click one to fly in. */
function Pin({ id, pin, active }: { id: string; pin: [number, number, number]; active: boolean }) {
  const setZone = useWorld((s) => s.setZone)
  const g = useRef<THREE.Group>(null)
  const hover = useRef(false)
  const phase = useRef(Math.random() * 6)
  useFrame((state, dt) => {
    if (!g.current) return
    const t = state.clock.elapsedTime
    g.current.position.y = pin[1] + Math.sin(t * 1.6 + phase.current) * 0.15
    g.current.rotation.y += dt * (active ? 2.4 : 0.8)
    const want = active ? 1.5 : hover.current ? 1.3 : 1
    g.current.scale.setScalar(g.current.scale.x + (want - g.current.scale.x) * Math.min(1, dt * 8))
  })
  return (
    <group
      ref={g}
      position={pin}
      onClick={(e) => {
        if (fromUi(e)) return
        e.stopPropagation()
        setZone(active ? null : id)
        audio.play('pluck', 0.6)
      }}
      onPointerOver={(e) => {
        if (fromUi(e)) return
        e.stopPropagation()
        hover.current = true
        setPointing(true)
      }}
      onPointerOut={() => {
        hover.current = false
        setPointing(false)
      }}
    >
      {/* the head of the pin, with a fat invisible hit area around it */}
      <mesh>
        <sphereGeometry args={[0.32, 24, 16]} />
        <meshStandardMaterial color={VIOLET} emissive={VIOLET} emissiveIntensity={active ? 1.2 : 0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.5, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.18, 0.55, 20]} />
        <meshStandardMaterial color={VIOLET} roughness={0.35} />
      </mesh>
      <mesh visible={false}>
        <sphereGeometry args={[0.8, 8, 8]} />
      </mesh>
    </group>
  )
}

/**
 * Venue: the floor as a little diorama. Drag to turn it, click a pin (or a
 * zone in the list) to fly in to that part of the room.
 */
export default function VenueStation({ near }: StationProps) {
  const side = useSide(0.42)
  const zone = useWorld((s) => s.zone)
  const group = useRef<THREE.Group>(null)
  const yaw = useRef(YAW)
  const yawTarget = useRef(YAW)
  const zoom = useRef(1)
  const focal = useRef(CENTRE.clone())
  const drag = useRef<{ x: number; yaw: number } | null>(null)
  const ring = useRef<THREE.Mesh>(null)

  const base = side.s * (side.portrait ? 0.2 : 0.245)
  const active = ZONES.find((z) => z.id === zone)

  useFrame((state, rawDt) => {
    const g = group.current
    if (!g || !near) return
    const dt = Math.min(rawDt, 1 / 30)
    const k = 1 - Math.exp(-dt * 3)

    if (!drag.current) {
      // drift back toward the home angle (or the zone's best angle) once let go
      const home = YAW + state.pointer.x * 0.12
      yawTarget.current += (home - yawTarget.current) * dt * 0.4
    }
    yaw.current += (yawTarget.current - yaw.current) * k
    zoom.current += ((active ? 1.2 : 1) - zoom.current) * k
    // lean toward the zone rather than centring it, so the floor stays clear of the text
    const want = active ? v.set(...active.pin).setY(0.8).lerp(CENTRE, 0.45) : CENTRE
    focal.current.lerp(want, k)

    // place the group so the focused point of the floor sits at the station's focal point
    const s = base * zoom.current
    euler.set(TILT - state.pointer.y * 0.05, yaw.current, 0)
    q.setFromEuler(euler)
    g.quaternion.copy(q)
    g.scale.setScalar(s)
    v.copy(focal.current).multiplyScalar(s).applyQuaternion(q)
    // a focused zone sits a little off centre, away from the text
    const nudge = active && !side.portrait ? 0.3 * side.dir : 0
    g.position.set(side.x + nudge - v.x, side.y - 0.55 - v.y + Math.sin(state.clock.elapsedTime * 0.5) * 0.04, -1 - v.z)

    // a glowing ring on the floor under the focused zone
    const r = ring.current
    if (r) {
      const mat = r.material as THREE.MeshBasicMaterial
      mat.opacity += ((active ? 0.85 : 0) - mat.opacity) * k
      if (active) r.position.set(active.pin[0], 0.06, active.pin[2])
      r.visible = mat.opacity > 0.01
      r.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2.4) * 0.05)
    }
  })

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (fromUi(e)) return
    ;(e.target as unknown as Element).setPointerCapture?.(e.pointerId)
    drag.current = { x: e.nativeEvent.clientX, yaw: yawTarget.current }
    setGrabbing(true)
  }
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return
    const dx = e.nativeEvent.clientX - drag.current.x
    yawTarget.current = Math.max(YAW - 1.4, Math.min(YAW + 1.4, drag.current.yaw + dx * 0.006))
  }
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return
    ;(e.target as unknown as Element).releasePointerCapture?.(e.pointerId)
    drag.current = null
    setGrabbing(false)
  }

  return (
    <group ref={group} position={[side.x, side.y, -1]} scale={base}>
      <group onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <Diorama shadows={near} />
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[1.5, 1.75, 64]} />
        <meshBasicMaterial color={VIOLET} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
      {ZONES.map((z) => (
        <Pin key={z.id} id={z.id} pin={[z.pin[0], z.pin[1] + 1.2, z.pin[2]]} active={z.id === zone} />
      ))}
    </group>
  )
}
