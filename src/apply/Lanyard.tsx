import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useRopeJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from '@react-three/rapier'
import * as THREE from 'three'
import { useCanvasTexture } from '../three/useCanvasTexture'
import { chrome } from '../three/materials'
import { PASS_H, PASS_W, drawPassBack, drawPassFront, drawRibbon, type PassData } from './pass'

type Body = RapierRigidBody & { lerped?: THREE.Vector3 }

const SEGMENTS = 32
const RIBBON_HALF = 0.11

/** Flat ribbon geometry rebuilt from the rope curve every frame. */
function useRibbonGeometry() {
  return useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array((SEGMENTS + 1) * 2 * 3)
    const uv = new Float32Array((SEGMENTS + 1) * 2 * 2)
    const idx: number[] = []
    for (let i = 0; i <= SEGMENTS; i++) {
      uv.set([(i / SEGMENTS) * 5, 0, (i / SEGMENTS) * 5, 1], i * 4)
      if (i < SEGMENTS) {
        const a = i * 2
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(idx)
    return g
  }, [])
}

function Band({ pass }: { pass: PassData }) {
  const fixed = useRef<Body>(null!)
  const j1 = useRef<Body>(null!)
  const j2 = useRef<Body>(null!)
  const j3 = useRef<Body>(null!)
  const card = useRef<Body>(null!)
  const ribbon = useRef<THREE.Mesh>(null)
  const { camera } = useThree()

  const vec = useMemo(() => new THREE.Vector3(), [])
  const ang = useMemo(() => new THREE.Vector3(), [])
  const rot = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const tangent = useMemo(() => new THREE.Vector3(), [])
  const side = useMemo(() => new THREE.Vector3(), [])
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], false, 'chordal'),
    [],
  )
  const geometry = useRibbonGeometry()
  const [dragged, drag] = useState<THREE.Vector3 | false>(false)
  const [hovered, hover] = useState(false)

  const front = useCanvasTexture(PASS_W, PASS_H, (ctx) => drawPassFront(ctx, pass), [JSON.stringify(pass)])
  const back = useCanvasTexture(PASS_W, PASS_H, (ctx) => drawPassBack(ctx, pass), [pass.color])
  const ribbonTex = useCanvasTexture(1024, 128, (ctx, w, h) => drawRibbon(ctx, w, h, pass.color), [pass.color])
  ribbonTex.wrapS = THREE.RepeatWrapping

  const segment = { type: 'dynamic' as const, canSleep: true, colliders: false as const, angularDamping: 2, linearDamping: 2 }

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 1])
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 1])
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 1])
  useSphericalJoint(j3, card, [[0, 0, 0], [0, 1.45, 0]])

  useEffect(() => {
    document.body.style.cursor = dragged ? 'grabbing' : hovered ? 'grab' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [dragged, hovered])

  useFrame((state, delta) => {
    if (dragged) {
      vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(camera)
      dir.copy(vec).sub(camera.position).normalize()
      vec.add(dir.multiplyScalar(camera.position.length()))
      ;[card, j1, j2, j3, fixed].forEach((r) => r.current?.wakeUp())
      card.current?.setNextKinematicTranslation({ x: vec.x - dragged.x, y: vec.y - dragged.y, z: vec.z - dragged.z })
    }
    if (!fixed.current || !j1.current || !j2.current || !j3.current || !card.current) return

    // smooth the middle joints to kill jitter when over-stretched
    ;[j1, j2].forEach((r) => {
      const b = r.current
      if (!b.lerped) b.lerped = new THREE.Vector3().copy(b.translation() as THREE.Vector3)
      const dist = Math.max(0.1, Math.min(1, b.lerped.distanceTo(b.translation() as THREE.Vector3)))
      b.lerped.lerp(b.translation() as THREE.Vector3, delta * (10 + dist * 40))
    })
    curve.points[0].copy(j3.current.translation() as THREE.Vector3)
    curve.points[1].copy(j2.current.lerped!)
    curve.points[2].copy(j1.current.lerped!)
    curve.points[3].copy(fixed.current.translation() as THREE.Vector3)

    // rebuild the flat ribbon along the curve
    const pos = geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS
      const p = curve.getPoint(t)
      curve.getTangent(t, tangent)
      side.set(tangent.y, -tangent.x, 0).normalize().multiplyScalar(RIBBON_HALF)
      pos.setXYZ(i * 2, p.x - side.x, p.y - side.y, p.z)
      pos.setXYZ(i * 2 + 1, p.x + side.x, p.y + side.y, p.z)
    }
    pos.needsUpdate = true
    geometry.computeBoundingSphere()

    // tilt the card back toward the viewer
    ang.copy(card.current.angvel() as THREE.Vector3)
    const r = card.current.rotation()
    rot.set(r.x, r.y, r.z)
    card.current.setAngvel({ x: ang.x, y: ang.y - rot.y * 0.25, z: ang.z }, true)
  })

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    ;(e.target as unknown as Element).setPointerCapture(e.pointerId)
    drag(new THREE.Vector3().copy(e.point).sub(vec.copy(card.current.translation() as THREE.Vector3)))
  }
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    ;(e.target as unknown as Element).releasePointerCapture(e.pointerId)
    drag(false)
  }

  return (
    <>
      <group position={[0, 4, 0]}>
        <RigidBody ref={fixed} {...segment} type="fixed" />
        <RigidBody position={[0.5, 0, 0]} ref={j1} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1, 0, 0]} ref={j2} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.5, 0, 0]} ref={j3} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[2, 0, 0]} ref={card} {...segment} type={dragged ? 'kinematicPosition' : 'dynamic'}>
          <CuboidCollider args={[0.8, 1.125, 0.01]} />
          <group
            onPointerOver={() => hover(true)}
            onPointerOut={() => hover(false)}
            onPointerUp={onUp}
            onPointerDown={onDown}
          >
            <RoundedBox args={[1.6, 2.25, 0.03]} radius={0.06} smoothness={3}>
              <meshPhysicalMaterial color="#f4efe6" roughness={0.4} clearcoat={1} clearcoatRoughness={0.2} />
            </RoundedBox>
            <mesh position={[0, 0, 0.0161]}>
              <planeGeometry args={[1.54, 2.19]} />
              <meshPhysicalMaterial map={front} roughness={0.35} clearcoat={1} clearcoatRoughness={0.15} />
            </mesh>
            <mesh position={[0, 0, -0.0161]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[1.54, 2.19]} />
              <meshPhysicalMaterial map={back} roughness={0.35} clearcoat={1} clearcoatRoughness={0.15} />
            </mesh>
            {/* clip */}
            <RoundedBox args={[0.34, 0.16, 0.08]} radius={0.03} position={[0, 1.2, 0]} material={chrome()} />
            <mesh position={[0, 1.34, 0]} rotation={[0, 0, 0]} material={chrome()}>
              <torusGeometry args={[0.09, 0.025, 10, 24]} />
            </mesh>
          </group>
        </RigidBody>
      </group>
      <mesh ref={ribbon} geometry={geometry} frustumCulled={false}>
        <meshStandardMaterial map={ribbonTex} side={THREE.DoubleSide} roughness={0.6} />
      </mesh>
    </>
  )
}

export default function Lanyard({ pass }: { pass: PassData }) {
  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[2, 4, 6]} intensity={1.6} />
      <Physics interpolate gravity={[0, -40, 0]} timeStep={1 / 60}>
        <Band pass={pass} />
      </Physics>
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2} color="white" position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={6} color="white" position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
    </>
  )
}
