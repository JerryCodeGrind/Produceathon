import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import Keyboard from '../../three/instruments/Keyboard'
import Guitar from '../../three/instruments/Guitar'
import Synth from '../../three/instruments/Synth'
import Mic from '../../three/instruments/Mic'
import Headphones from '../../three/instruments/Headphones'
import Speaker from '../../three/instruments/Speaker'
import Cassette from '../../three/instruments/Cassette'
import Vinyl from '../../three/instruments/Vinyl'
import { onTrigger } from '../../audio/bus'
import type { SoundId } from '../../audio/sounds'
import { audio } from '../../audio'
import { CAM_DIST, fromUi, setGrabbing, useFrameSize, VIOLET_SOFT } from '../frame'
import type { StationProps } from '../World'

type V3 = [number, number, number]
type Box = { half: V3; at?: V3 }

type Item = {
  key: string
  el: ReactNode
  /** home in screen space: fx/fy are -1..1 of the half-viewport, z is depth */
  at: V3
  rot: V3
  scale: number
  /** collision boxes in model units (before scale) */
  boxes: Box[]
  sound?: SoundId
  /** the record starts/stops the site-wide beat instead of playing one sound */
  toggle?: boolean
  /** shown on small screens too */
  mobile?: boolean
}

const ITEMS: Item[] = [
  { key: 'keys', el: <Keyboard />, at: [-0.66, 0.62, -0.8], rot: [0.75, 0.35, -0.1], scale: 0.62, boxes: [{ half: [1.7, 0.27, 0.78], at: [0, 0.08, 0] }], sound: 'chord', mobile: true },
  { key: 'mic', el: <Mic />, at: [-0.36, 0.78, -2.4], rot: [0.15, 0, -0.4], scale: 0.55, boxes: [{ half: [0.55, 1.32, 0.55], at: [0, -0.22, 0] }], sound: 'vox' },
  { key: 'vinyl', el: <Vinyl />, at: [0.66, 0.6, -1.4], rot: [0.12, -0.42, 0.1], scale: 0.66, boxes: [{ half: [1.48, 1.05, 0.15], at: [0.07, 0, -0.03] }], toggle: true, mobile: true },
  { key: 'speaker', el: <Speaker />, at: [0.9, -0.06, -1.8], rot: [0.04, -0.5, 0.06], scale: 0.72, boxes: [{ half: [0.7, 1.12, 0.62] }], sound: 'bass', mobile: true },
  {
    key: 'guitar',
    el: <Guitar />,
    at: [0.66, -0.66, 0.4],
    rot: [0.15, -0.3, -0.85],
    scale: 0.4,
    boxes: [
      { half: [1.05, 1.13, 0.22], at: [0, 0, 0.1] },
      { half: [0.3, 1.25, 0.14], at: [0, 2.3, 0.1] },
    ],
    sound: 'pluck',
    mobile: true,
  },
  { key: 'synth', el: <Synth />, at: [-0.6, -0.72, 0.4], rot: [0.9, -0.15, 0.06], scale: 0.52, boxes: [{ half: [1.45, 0.25, 0.88], at: [0.05, 0.08, 0] }], sound: 'lead' },
  { key: 'headphones', el: <Headphones />, at: [-0.9, -0.08, -1.4], rot: [-0.2, 0.4, 0.22], scale: 0.48, boxes: [{ half: [1.3, 0.9, 0.45], at: [0, 0.3, 0] }], sound: 'hat', mobile: true },
  { key: 'cassette', el: <Cassette />, at: [0.1, -0.8, -0.8], rot: [0.2, 0.55, 0.18], scale: 0.58, boxes: [{ half: [1.1, 0.7, 0.16] }], sound: 'snare', mobile: true },
]

const Z_FRONT = 2.4
const Z_BACK = -3.4
/** how far toward you a grabbed object lifts */
const LIFT = 1.3

/** Shared by all the bodies: pointer speed, sound permission, and which object is in focus. */
type Shared = {
  pointerVel: THREE.Vector2
  interacted: boolean
  lastSound: number
  focus: string | null
  focusPos: THREE.Vector3
  grabbing: boolean
}

/** Invisible walls at the edges of the screen (and front/back) so nothing drifts away. */
function Walls({ hw, hh }: { hw: number; hh: number }) {
  const T = 2
  const zMid = (Z_FRONT + Z_BACK) / 2
  const zHalf = (Z_FRONT - Z_BACK) / 2 + T
  return (
    <RigidBody type="fixed" key={`${hw.toFixed(2)}x${hh.toFixed(2)}`} colliders={false} restitution={0.7} friction={0.1}>
      <CuboidCollider args={[T, hh + T, zHalf]} position={[-hw - T, 0, zMid]} />
      <CuboidCollider args={[T, hh + T, zHalf]} position={[hw + T, 0, zMid]} />
      <CuboidCollider args={[hw + T, T, zHalf]} position={[0, hh + T, zMid]} />
      <CuboidCollider args={[hw + T, T, zHalf]} position={[0, -hh - T, zMid]} />
      <CuboidCollider args={[hw + T, hh + T, T]} position={[0, 0, Z_FRONT + T]} />
      <CuboidCollider args={[hw + T, hh + T, T]} position={[0, 0, Z_BACK - T]} />
    </RigidBody>
  )
}

const tmp = new THREE.Vector3()
const dir = new THREE.Vector3()
const qHome = new THREE.Quaternion()
const qNow = new THREE.Quaternion()
const qDiff = new THREE.Quaternion()
const qIdle = new THREE.Quaternion()
const eIdle = new THREE.Euler()

type Drag = {
  offset: THREE.Vector3
  /** depth it floats at while held (lifted toward the camera) */
  z: number
  /** depth it came from, which it drifts back to after the throw */
  z0: number
  x0: number
  y0: number
  t0: number
  /** smoothed velocity of the pointer target, used for the throw */
  vel: THREE.Vector3
  last: THREE.Vector3 | null
}

const GLIDE_DAMPING = 0.28
const REST_DAMPING = 0.9

function Floater({
  item,
  home: homeProp,
  scale,
  index,
  shared,
  near,
}: {
  item: Item
  home: V3
  scale: number
  index: number
  shared: Shared
  near: boolean
}) {
  const rb = useRef<RapierRigidBody>(null)
  const visual = useRef<THREE.Group>(null)
  const drag = useRef<Drag | null>(null)
  const home = useRef(new THREE.Vector3(...homeProp))
  const settling = useRef(0) // timestamp of the throw, 0 when not settling
  const lastNudge = useRef(0)
  const grow = useRef(0)
  const [hovered, setHovered] = useState(false)
  const { camera } = useThree()
  const homeQuat = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(...item.rot)), [item.rot])

  // follow layout changes (resize) unless someone has moved this one by hand
  const moved = useRef(false)
  useEffect(() => {
    if (!moved.current) home.current.set(...homeProp)
  }, [homeProp])

  const release = (throwIt: boolean) => {
    const d = drag.current
    const b = rb.current
    drag.current = null
    shared.grabbing = false
    setGrabbing(false)
    if (!d || !b) return
    if (throwIt) {
      // keep the hand's motion, but cap it so things glide rather than fly
      const v = d.vel.clone().multiplyScalar(0.85)
      const sp = Math.hypot(v.x, v.y)
      if (sp > 11) v.multiplyScalar(11 / sp)
      const p = b.translation()
      b.setLinearDamping(GLIDE_DAMPING)
      b.setLinvel({ x: v.x, y: v.y, z: (d.z0 - p.z) * 1.2 }, true)
      const m = b.mass()
      b.applyTorqueImpulse({ x: -v.y * 0.012 * m, y: v.x * 0.012 * m, z: -v.x * 0.02 * m }, true)
      home.current.z = d.z0
      settling.current = performance.now()
    } else {
      home.current.z = d.z0
    }
  }

  // if the pointer is released somewhere we don't hear about, still let go
  useEffect(() => {
    const end = () => drag.current && release(true)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // cast soft shadows onto the backdrop
  useLayoutEffect(() => {
    visual.current?.traverse((o) => {
      const mesh = o as THREE.Mesh
      // skip see-through effect meshes (like the mic's voice rings)
      if (mesh.isMesh && !(mesh.material as THREE.Material).transparent) mesh.castShadow = true
    })
  }, [])

  // a small hop whenever this instrument's own sound plays (the beat makes things jiggle)
  useEffect(() => {
    if (!item.sound) return
    return onTrigger((id, velocity) => {
      const b = rb.current
      if (!b || drag.current || id !== item.sound) return
      const m = b.mass()
      b.applyImpulse({ x: (Math.random() - 0.5) * 0.3 * m, y: (0.2 + velocity * 0.25) * m, z: 0 }, true)
      b.applyTorqueImpulse({ x: 0, y: 0, z: (Math.random() - 0.5) * 0.04 * m }, true)
    })
  }, [item.sound])

  useFrame((state, rawDt) => {
    const b = rb.current
    if (!b || !near) return
    const dt = Math.min(rawDt, 1 / 30)
    const p = b.translation()
    const v = b.linvel()
    const d = drag.current

    // grow a little on hover, more while held (the visual only; the collider stays put)
    const want = d ? 1 : hovered ? 0.4 : 0
    grow.current += (want - grow.current) * Math.min(1, dt * 10)
    visual.current?.scale.setScalar(scale * (1 + grow.current * 0.14))
    if (d || hovered) {
      shared.focus = item.key
      shared.focusPos.set(p.x, p.y, p.z)
    } else if (shared.focus === item.key) {
      shared.focus = null
    }

    if (d) {
      // the point under the pointer on a plane parallel to the screen
      tmp.set(state.pointer.x, state.pointer.y, 0.5).unproject(camera)
      dir.copy(tmp).sub(camera.position).normalize()
      const t = (d.z - camera.position.z) / dir.z
      tmp.copy(camera.position).addScaledVector(dir, t).add(d.offset)

      // remember how fast the hand is moving, smoothed, for the throw
      if (d.last) {
        const inv = 1 / Math.max(dt, 1 / 240)
        d.vel.lerp(new THREE.Vector3((tmp.x - d.last.x) * inv, (tmp.y - d.last.y) * inv, 0), Math.min(1, dt * 14))
        d.last.copy(tmp)
      } else d.last = tmp.clone()

      // follow on a soft spring, so it trails the hand a little
      let tx = (tmp.x - p.x) * 7
      let ty = (tmp.y - p.y) * 7
      const sp = Math.hypot(tx, ty)
      if (sp > 15) {
        tx *= 15 / sp
        ty *= 15 / sp
      }
      const k = Math.min(1, dt * 10)
      b.setLinvel({ x: v.x + (tx - v.x) * k, y: v.y + (ty - v.y) * k, z: (d.z - p.z) * 5 }, true)

      // swing with the motion: lean into the direction it's being dragged
      const av = b.angvel()
      const ka = Math.min(1, dt * 6)
      b.setAngvel(
        {
          x: av.x + (-d.vel.y * 0.08 - av.x) * ka,
          y: av.y + (d.vel.x * 0.08 - av.y) * ka,
          z: av.z + (-d.vel.x * 0.05 - av.z) * ka,
        },
        true,
      )
      return
    }

    // after a throw, wherever it comes to rest becomes its new home
    const speed = Math.hypot(v.x, v.y, v.z)
    if (settling.current && (speed < 0.3 || performance.now() - settling.current > 6000)) {
      settling.current = 0
      moved.current = true
      home.current.set(p.x, p.y, home.current.z)
      b.setLinearDamping(REST_DAMPING)
    }

    // gentle spring home, with a slow idle drift
    const tt = state.clock.elapsedTime + index * 1.7
    const hx = home.current.x + Math.sin(tt * 0.35) * 0.12
    const hy = home.current.y + Math.sin(tt * 0.52) * 0.16
    const hz = home.current.z
    const kp = settling.current ? 0 : 1.6
    const kd = settling.current ? 0 : 1.7
    const kz = settling.current ? 0.8 : kp
    b.setLinvel(
      {
        x: v.x + ((hx - p.x) * kp - v.x * kd) * dt,
        y: v.y + ((hy - p.y) * kp - v.y * kd) * dt,
        z: v.z + ((hz - p.z) * kz - v.z * 1.7) * dt,
      },
      true,
    )

    // and slowly turn back to a flattering angle
    const r = b.rotation()
    qNow.set(r.x, r.y, r.z, r.w)
    qHome.copy(homeQuat)
    qHome.multiply(qIdle.setFromEuler(eIdle.set(Math.sin(tt * 0.3) * 0.06, Math.sin(tt * 0.4) * 0.1, 0)))
    qDiff.copy(qHome).multiply(qNow.invert())
    if (qDiff.w < 0) qDiff.set(-qDiff.x, -qDiff.y, -qDiff.z, -qDiff.w)
    const angle = 2 * Math.acos(Math.min(1, qDiff.w))
    const s = Math.sqrt(1 - qDiff.w * qDiff.w)
    const ax = s < 1e-4 ? 0 : qDiff.x / s
    const ay = s < 1e-4 ? 0 : qDiff.y / s
    const az = s < 1e-4 ? 0 : qDiff.z / s
    const av = b.angvel()
    const blend = Math.min(1, dt * (settling.current ? 0.8 : 1.6))
    b.setAngvel(
      {
        x: av.x + (ax * angle * 1.6 - av.x) * blend,
        y: av.y + (ay * angle * 1.6 - av.y) * blend,
        z: av.z + (az * angle * 1.6 - av.z) * blend,
      },
      true,
    )
  })

  const play = () => {
    if (item.toggle) audio.toggle()
    else if (item.sound) audio.play(item.sound, 0.9)
    const b = rb.current
    if (b) {
      const m = b.mass()
      b.applyImpulse({ x: 0, y: 0.6 * m, z: 0.3 * m }, true)
      b.applyTorqueImpulse({ x: 0.03 * m, y: (Math.random() - 0.5) * 0.06 * m, z: (Math.random() - 0.5) * 0.06 * m }, true)
    }
  }

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (fromUi(e)) return
    e.stopPropagation()
    // (the canvas listens passively, so text selection is blocked with the is-grabbing class instead)
    shared.interacted = true
    shared.grabbing = true
    audio.preload()
    ;(e.target as unknown as Element).setPointerCapture?.(e.pointerId)
    const b = rb.current
    if (!b) return
    const p = b.translation()
    const z = Math.min(Z_FRONT - 0.8, p.z + LIFT)
    settling.current = 0
    b.setLinearDamping(REST_DAMPING)
    drag.current = {
      // grab point, projected onto the lifted plane
      offset: new THREE.Vector3((p.x - e.point.x) * 0.6, (p.y - e.point.y) * 0.6, 0),
      z,
      z0: home.current.z,
      x0: e.nativeEvent.clientX,
      y0: e.nativeEvent.clientY,
      t0: performance.now(),
      vel: new THREE.Vector3(),
      last: null,
    }
    setGrabbing(true)
  }

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current
    if (!d) return
    ;(e.target as unknown as Element).releasePointerCapture?.(e.pointerId)
    const dist = Math.hypot(e.nativeEvent.clientX - d.x0, e.nativeEvent.clientY - d.y0)
    const tap = dist < 6 && performance.now() - d.t0 < 300
    release(!tap)
    if (tap) play()
  }

  // sweeping the cursor past an object gives it a soft push; the spring brings it home
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (drag.current || shared.grabbing) return
    const pv = shared.pointerVel
    const sp = pv.length()
    const now = performance.now()
    if (sp < 1.6 || now - lastNudge.current < 550) return
    const b = rb.current
    if (!b) return
    e.stopPropagation()
    lastNudge.current = now
    shared.interacted = true
    const m = b.mass()
    const f = Math.min(sp, 6) * 0.06 * m
    b.applyImpulse({ x: (pv.x / sp) * f, y: (pv.y / sp) * f, z: 0 }, true)
    b.applyTorqueImpulse({ x: (pv.y / sp) * 0.02 * m, y: 0, z: -(pv.x / sp) * 0.03 * m }, true)
  }

  // instruments that hit each other hard enough make a sound
  const onHit = ({ other }: { other: { rigidBody?: RapierRigidBody } }) => {
    const b = rb.current
    if (!b || !shared.interacted) return
    const a = b.linvel()
    const o = other.rigidBody?.linvel() ?? { x: 0, y: 0, z: 0 }
    const rel = Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z)
    const now = performance.now()
    if (rel < 3 || now - shared.lastSound < 80) return
    shared.lastSound = now
    audio.play(item.sound ?? 'rim', Math.min(0.75, 0.2 + rel / 16))
  }

  return (
    <RigidBody
      ref={rb}
      colliders={false}
      position={[homeProp[0], homeProp[1] - 0.6, homeProp[2]]}
      rotation={item.rot}
      linearDamping={REST_DAMPING}
      angularDamping={1.2}
      restitution={0.6}
      friction={0.2}
      ccd
      onCollisionEnter={onHit}
    >
      {item.boxes.map((bx, i) => (
        <CuboidCollider
          key={i}
          args={[bx.half[0] * scale, bx.half[1] * scale, bx.half[2] * scale]}
          position={bx.at ? [bx.at[0] * scale, bx.at[1] * scale, bx.at[2] * scale] : undefined}
        />
      ))}
      <group
        ref={visual}
        scale={scale}
        name={item.key}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerMove={onMove}
        onPointerOver={(e) => {
          if (fromUi(e)) return
          e.stopPropagation()
          setHovered(true)
          if (!drag.current) document.body.style.cursor = 'grab'
        }}
        onPointerOut={() => {
          setHovered(false)
          if (!drag.current) document.body.style.cursor = ''
        }}
      >
        {item.el}
      </group>
    </RigidBody>
  )
}

/** A soft violet light that follows whatever you're hovering or holding. */
function Highlight({ shared }: { shared: Shared }) {
  const light = useRef<THREE.PointLight>(null)
  useFrame((_, dt) => {
    const l = light.current
    if (!l) return
    const want = shared.focus ? (shared.grabbing ? 16 : 7) : 0
    l.intensity += (want - l.intensity) * Math.min(1, dt * 8)
    if (shared.focus) l.position.lerp(tmp.set(shared.focusPos.x, shared.focusPos.y + 0.6, shared.focusPos.z + 2.2), Math.min(1, dt * 14))
  })
  return <pointLight ref={light} color={VIOLET_SOFT} intensity={0} distance={7} decay={2} />
}

function Scene({ shared, near }: { shared: Shared; near: boolean }) {
  const { hw, hh, portrait } = useFrameSize()
  const s = portrait ? Math.min((hw * 2) / 6.4, 0.8) : Math.min((hw * 2) / 12, (hh * 2) / 6.6, 1.25)
  const items = portrait ? ITEMS.filter((it) => it.mobile) : ITEMS

  // track pointer velocity in world units per second, smoothed, for the soft pushes
  const last = useRef(new THREE.Vector2())
  useFrame((state, dt) => {
    if (!near) return
    const p = state.pointer
    const vx = (p.x - last.current.x) / Math.max(dt, 1 / 120)
    const vy = (p.y - last.current.y) / Math.max(dt, 1 / 120)
    shared.pointerVel.x += (vx * hw - shared.pointerVel.x) * 0.25
    shared.pointerVel.y += (vy * hh - shared.pointerVel.y) * 0.25
    last.current.copy(p)
  })

  return (
    <>
      <Walls hw={hw} hh={hh} />
      {items.map((item, i) => {
        let [fx, fy] = item.at
        const z = item.at[2]
        if (portrait) {
          // keep the middle band clear for the title on tall screens
          fy = Math.sign(fy || 1) * (0.5 + Math.abs(fy) * 0.45)
          fx *= 0.75
        }
        // perspective compensation so fx/fy stay in screen space at any depth
        const k = (CAM_DIST - z) / CAM_DIST
        const home: V3 = [fx * hw * k * 0.94, fy * hh * k * 0.9, z]
        return <Floater key={item.key} item={item} home={home} scale={item.scale * s} index={i} shared={shared} near={near} />
      })}
      <Highlight shared={shared} />
    </>
  )
}

/** The hero: studio gear floating in zero gravity. Grab it, throw it, knock things over. */
export default function Studio({ near }: StationProps) {
  const debug = useMemo(() => typeof window !== 'undefined' && window.location.search.includes('physics-debug'), [])
  const shared = useMemo<Shared>(
    () => ({ pointerVel: new THREE.Vector2(), interacted: false, lastSound: 0, focus: null, focusPos: new THREE.Vector3(), grabbing: false }),
    [],
  )
  return (
    <>
      {/* shadows come from a spotlight beside the camera, so each one sits just behind its object */}
      <spotLight
        position={[0.7, 1.6, CAM_DIST - 0.5]}
        angle={0.62}
        penumbra={1}
        decay={0}
        intensity={0.35}
        castShadow={near}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={10}
        shadow-blurSamples={16}
        shadow-bias={-0.0006}
        shadow-camera-near={2}
        shadow-camera-far={24}
      />
      <Physics gravity={[0, 0, 0]} timeStep={1 / 60} interpolate paused={!near} debug={debug}>
        <Scene shared={shared} near={near} />
      </Physics>
      <mesh position={[0, 0, Z_BACK - 0.6]} receiveShadow>
        <planeGeometry args={[80, 50]} />
        <shadowMaterial transparent opacity={0.1} />
      </mesh>
    </>
  )
}
