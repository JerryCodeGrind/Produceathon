import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import MouseParallax from '../three/MouseParallax'
import Keyboard from '../three/instruments/Keyboard'
import Guitar from '../three/instruments/Guitar'
import Synth from '../three/instruments/Synth'
import Mic from '../three/instruments/Mic'
import Headphones from '../three/instruments/Headphones'
import Speaker from '../three/instruments/Speaker'
import Cassette from '../three/instruments/Cassette'
import Vinyl from '../three/instruments/Vinyl'
import { onTrigger } from '../audio/bus'
import type { SoundId } from '../audio/sounds'
import { audio } from '../audio'
import { useInView } from '../hooks/useInView'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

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

const CAM_Z = 10
const Z_FRONT = 2.4
const Z_BACK = -3.4

/** Shared between bodies: pointer velocity (for flicks) and whether sound is allowed yet. */
type Shared = { pointerVel: THREE.Vector2; interacted: boolean; lastSound: number }

/** Invisible walls at the edges of the screen (and front/back) so nothing drifts away. */
function Walls() {
  const { viewport } = useThree()
  const hw = viewport.width / 2
  const hh = viewport.height / 2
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

type Drag = { offset: THREE.Vector3; z: number; x0: number; y0: number; t0: number }

function Floater({
  item,
  home: homeProp,
  scale,
  index,
  shared,
}: {
  item: Item
  home: V3
  scale: number
  index: number
  shared: Shared
}) {
  const rb = useRef<RapierRigidBody>(null)
  const visual = useRef<THREE.Group>(null)
  const drag = useRef<Drag | null>(null)
  const home = useRef(new THREE.Vector3(...homeProp))
  const settling = useRef(false)
  const lastFlick = useRef(0)
  const hover = useRef(0)
  const [hovered, setHovered] = useState(false)
  const { camera } = useThree()
  const homeQuat = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(...item.rot)), [item.rot])

  // follow layout changes (resize) unless someone has moved this one by hand
  const moved = useRef(false)
  useEffect(() => {
    if (!moved.current) home.current.set(...homeProp)
  }, [homeProp])

  // if the pointer is released somewhere we don't hear about, still let go
  useEffect(() => {
    const end = () => {
      if (!drag.current) return
      drag.current = null
      settling.current = true
      document.body.style.cursor = ''
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [])

  // cast soft shadows onto the backdrop
  useLayoutEffect(() => {
    visual.current?.traverse((o) => {
      const mesh = o as THREE.Mesh
      // skip see-through effect meshes (like the mic's voice rings)
      if (mesh.isMesh && !(mesh.material as THREE.Material).transparent) mesh.castShadow = true
    })
  }, [])

  // a small nudge whenever this instrument's own sound plays (the beat makes things jiggle)
  useEffect(() => {
    if (!item.sound) return
    return onTrigger((id, velocity) => {
      const b = rb.current
      if (!b || drag.current || id !== item.sound) return
      const m = b.mass()
      b.applyImpulse({ x: (Math.random() - 0.5) * 0.4 * m, y: (0.25 + velocity * 0.35) * m, z: 0 }, true)
      b.applyTorqueImpulse({ x: 0, y: 0, z: (Math.random() - 0.5) * 0.06 * m }, true)
    })
  }, [item.sound])

  useFrame((state, rawDt) => {
    const b = rb.current
    if (!b) return
    const dt = Math.min(rawDt, 1 / 30)
    const p = b.translation()
    const v = b.linvel()

    // hover grow, on the visual only (the collider stays the same size)
    hover.current += ((hovered || drag.current ? 1 : 0) - hover.current) * Math.min(1, dt * 12)
    visual.current?.scale.setScalar(scale * (1 + hover.current * 0.06))

    if (drag.current) {
      // follow the pointer on a plane parallel to the screen
      tmp.set(state.pointer.x, state.pointer.y, 0.5).unproject(camera)
      dir.copy(tmp).sub(camera.position).normalize()
      const t = (drag.current.z - camera.position.z) / dir.z
      tmp.copy(camera.position).addScaledVector(dir, t).add(drag.current.offset)
      const k = 14
      let vx = (tmp.x - p.x) * k
      let vy = (tmp.y - p.y) * k
      const sp = Math.hypot(vx, vy)
      if (sp > 28) {
        vx *= 28 / sp
        vy *= 28 / sp
      }
      b.setLinvel({ x: vx, y: vy, z: (drag.current.z - p.z) * 4 }, true)
      const av = b.angvel()
      b.setAngvel({ x: av.x * 0.92, y: av.y * 0.92, z: av.z * 0.92 }, true)
      return
    }

    // after a throw, wherever it comes to rest becomes its new home
    const speed = Math.hypot(v.x, v.y, v.z)
    if (settling.current && speed < 0.35) {
      settling.current = false
      moved.current = true
      home.current.set(p.x, p.y, p.z)
    }

    // gentle spring home, with a slow idle drift
    const tt = state.clock.elapsedTime + index * 1.7
    const hx = home.current.x + Math.sin(tt * 0.35) * 0.12
    const hy = home.current.y + Math.sin(tt * 0.52) * 0.16
    const hz = home.current.z
    const kp = settling.current ? 0 : 2.4
    const kd = settling.current ? 0 : 1.8
    b.setLinvel(
      {
        x: v.x + ((hx - p.x) * kp - v.x * kd) * dt,
        y: v.y + ((hy - p.y) * kp - v.y * kd) * dt,
        z: v.z + ((hz - p.z) * kp - v.z * kd) * dt,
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
    const blend = Math.min(1, dt * 2)
    b.setAngvel(
      {
        x: av.x + (ax * angle * 2 - av.x) * blend,
        y: av.y + (ay * angle * 2 - av.y) * blend,
        z: av.z + (az * angle * 2 - av.z) * blend,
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
      b.applyImpulse({ x: 0, y: 0.9 * m, z: 0.6 * m }, true)
      b.applyTorqueImpulse({ x: 0.05 * m, y: (Math.random() - 0.5) * 0.1 * m, z: (Math.random() - 0.5) * 0.1 * m }, true)
    }
  }

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    shared.interacted = true
    audio.preload()
    ;(e.target as unknown as Element).setPointerCapture?.(e.pointerId)
    const b = rb.current
    if (!b) return
    const p = b.translation()
    drag.current = {
      offset: new THREE.Vector3(p.x - e.point.x, p.y - e.point.y, 0),
      z: p.z,
      x0: e.nativeEvent.clientX,
      y0: e.nativeEvent.clientY,
      t0: performance.now(),
    }
    document.body.style.cursor = 'grabbing'
  }

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current
    if (!d) return
    ;(e.target as unknown as Element).releasePointerCapture?.(e.pointerId)
    drag.current = null
    document.body.style.cursor = hovered ? 'grab' : ''
    const dist = Math.hypot(e.nativeEvent.clientX - d.x0, e.nativeEvent.clientY - d.y0)
    if (dist < 6 && performance.now() - d.t0 < 350) {
      play()
    } else {
      settling.current = true
    }
  }

  // a quick swipe across an object knocks it in that direction
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (drag.current) return
    const pv = shared.pointerVel
    const sp = pv.length()
    const now = performance.now()
    if (sp < 2.2 || now - lastFlick.current < 300) return
    const b = rb.current
    if (!b) return
    e.stopPropagation()
    lastFlick.current = now
    shared.interacted = true
    settling.current = true
    const m = b.mass()
    const f = Math.min(sp, 9) * 0.9 * m
    b.applyImpulse({ x: (pv.x / sp) * f, y: (pv.y / sp) * f, z: 0 }, true)
    b.applyTorqueImpulse({ x: (pv.y / sp) * 0.1 * m, y: 0, z: -(pv.x / sp) * 0.15 * m }, true)
  }

  // instruments that hit each other hard enough make a sound
  const onHit = ({ other }: { other: { rigidBody?: RapierRigidBody } }) => {
    const b = rb.current
    if (!b || !shared.interacted) return
    const a = b.linvel()
    const o = other.rigidBody?.linvel() ?? { x: 0, y: 0, z: 0 }
    const rel = Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z)
    const now = performance.now()
    if (rel < 3.2 || now - shared.lastSound < 70) return
    shared.lastSound = now
    audio.play(item.sound ?? 'rim', Math.min(0.85, 0.2 + rel / 14))
  }

  return (
    <RigidBody
      ref={rb}
      colliders={false}
      position={[homeProp[0], homeProp[1] - 0.8, homeProp[2]]}
      rotation={item.rot}
      linearDamping={0.6}
      angularDamping={0.9}
      restitution={0.75}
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

function Scene({ shared }: { shared: Shared }) {
  const { viewport, size } = useThree()
  const portrait = size.width < size.height * 0.9
  const hw = viewport.width / 2
  const hh = viewport.height / 2
  const s = portrait ? Math.min(viewport.width / 6.4, 0.8) : Math.min(viewport.width / 12, viewport.height / 6.6, 1.25)
  const items = portrait ? ITEMS.filter((it) => it.mobile) : ITEMS

  // track pointer velocity (NDC units per second) for flicks
  const last = useRef(new THREE.Vector2())
  useFrame((state, dt) => {
    const p = state.pointer
    const vx = (p.x - last.current.x) / Math.max(dt, 1 / 120)
    const vy = (p.y - last.current.y) / Math.max(dt, 1 / 120)
    shared.pointerVel.x += (vx * hw - shared.pointerVel.x) * 0.5
    shared.pointerVel.y += (vy * hh - shared.pointerVel.y) * 0.5
    last.current.copy(p)
  })

  return (
    <>
      <Walls />
      {items.map((item, i) => {
        let [fx, fy] = item.at
        const z = item.at[2]
        if (portrait) {
          // keep the middle band clear for the title on tall screens
          fy = Math.sign(fy || 1) * (0.5 + Math.abs(fy) * 0.45)
          fx *= 0.75
        }
        // perspective compensation so fx/fy stay in screen space at any depth
        const k = (CAM_Z - z) / CAM_Z
        const home: V3 = [fx * hw * k * 0.94, fy * hh * k * 0.9, z]
        return <Floater key={item.key} item={item} home={home} scale={item.scale * s} index={i} shared={shared} />
      })}
    </>
  )
}

/** A transparent backdrop that only shows the shadows falling on it. */
function ShadowCatcher() {
  return (
    <mesh position={[0, 0, Z_BACK - 0.6]} receiveShadow>
      <planeGeometry args={[80, 50]} />
      <shadowMaterial transparent opacity={0.1} />
    </mesh>
  )
}

export default function HeroScene() {
  const reduced = usePrefersReducedMotion()
  const [ref, inView] = useInView<HTMLDivElement>('0px')
  // add ?physics-debug to the URL to see the collision boxes
  const debug = useMemo(() => typeof window !== 'undefined' && window.location.search.includes('physics-debug'), [])
  const shared = useMemo<Shared>(() => ({ pointerVel: new THREE.Vector2(), interacted: false, lastSound: 0 }), [])

  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        shadows="variance"
        camera={{ position: [0, 0, CAM_Z], fov: 35, near: 0.1, far: 60 }}
        dpr={[1, 2]}
        frameloop={inView ? 'always' : 'never'}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // neutral tone mapping keeps the orange orange
          gl.toneMapping = THREE.NeutralToneMapping
        }}
        onPointerMissed={() => (document.body.style.cursor = '')}
      >
        <ambientLight intensity={0.9} />
        {/* key light: shapes the objects */}
        <directionalLight position={[-5, 7, 10]} intensity={1.6} />
        {/* shadows come from a spotlight beside the camera, so each one sits just behind its object */}
        <spotLight
          position={[0.7, 1.6, CAM_Z - 0.5]}
          angle={0.62}
          penumbra={1}
          decay={0}
          intensity={0.35}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-radius={10}
          shadow-blurSamples={16}
          shadow-bias={-0.0006}
          shadow-camera-near={2}
          shadow-camera-far={24}
        />
        <directionalLight position={[8, -2, 4]} intensity={0.6} />
        <Suspense fallback={null}>
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.4} position={[0, 7, 2]} rotation-x={Math.PI / 2} scale={[14, 6, 1]} color="#ffffff" />
            <Lightformer form="rect" intensity={1.6} position={[-8, 1, 4]} rotation-y={Math.PI / 2} scale={[8, 6, 1]} color="#fff4ea" />
            <Lightformer form="rect" intensity={1.2} position={[8, 0, 3]} rotation-y={-Math.PI / 2} scale={[6, 6, 1]} color="#eef1ff" />
            <Lightformer form="rect" intensity={0.6} position={[0, -6, 2]} rotation-x={-Math.PI / 2} scale={[14, 6, 1]} color="#f3f1ec" />
          </Environment>
          <Physics gravity={[0, 0, 0]} timeStep={1 / 60} interpolate paused={!inView} debug={debug}>
            <Scene shared={shared} />
          </Physics>
        </Suspense>
        <ShadowCatcher />
        <MouseParallax strength={0.35} dampingFactor={0.05} isEnabled={!reduced} />
      </Canvas>
    </div>
  )
}
