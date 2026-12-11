import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CAM_DIST } from './frame'
import { SPACING, usePath } from './path'
import { live } from './store'

const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const s = new THREE.Vector3()
const p = new THREE.Vector3()
const base = new THREE.Vector3()

type Item = { phase: number; x: number; y: number; rot: THREE.Euler; spin: THREE.Vector3; scale: number; bob: number }

/** How many objects pass by on each flight between two sections. */
const PER_FLIGHT = 7

/**
 * A few pearl and violet shapes that you pass on the way from one section to
 * the next. While you read they wait far ahead, out of sight; as you scroll
 * they come out of the haze, grow and slide past on the side where the next
 * section's scene will be, away from its text. They're placed around the
 * camera rather than in the world, so every flight gets the same calm handful.
 */
export default function Drifters({ sides }: { sides: number[] }) {
  const path = usePath(sides.length)
  const kinds = useMemo(
    () => [
      { geo: new THREE.SphereGeometry(0.55, 48, 32), color: '#F7F5FF' },
      { geo: new THREE.TorusGeometry(0.6, 0.15, 32, 96), color: '#7C63FF' },
      { geo: new THREE.IcosahedronGeometry(0.6, 0), color: '#CFC4FF' },
    ],
    [],
  )
  const items = useMemo(() => {
    let seed = 41
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out: Item[][] = kinds.map(() => [])
    for (let j = 0; j < PER_FLIGHT; j++) {
      out[j % kinds.length].push({
        // when, during a flight, it passes the camera (spread out so they never bunch up)
        phase: 0.48 + ((j + 0.2 + rnd() * 0.6) / PER_FLIGHT) * 0.46,
        // off to one side of the camera, so it slides off that edge
        x: 3.3 + rnd() * 4.6,
        y: (j % 2 ? 1 : -1) * (0.6 + rnd() * 3),
        rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
        spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.5),
        scale: 0.7 + rnd() * 0.6,
        bob: rnd() * 6,
      })
    }
    return out
  }, [kinds])

  const meshes = useRef<(THREE.InstancedMesh | null)[]>([])
  const size = useThree((st) => st.size)

  const place = (time: number) => {
    const n = Math.max(1, live.count)
    const t = Math.min(n - 1, Math.max(0, live.t))
    if (path && n > 1) path.cam.getPoint(t / (n - 1), base)
    else base.set(0, 0, CAM_DIST)
    const frac = t - Math.floor(t)
    const portrait = size.width / size.height < 0.9
    // the side of the section you're flying to (they're all out of sight when this switches)
    const dir = sides[Math.min(n - 1, Math.floor(t) + 1)] ?? 1

    items.forEach((list, k) => {
      const mesh = meshes.current[k]
      if (!mesh) return
      list.forEach((it, i) => {
        // distance ahead of the camera: shrinks as you fly, wraps once it's behind you
        let a = it.phase - frac
        if (a < 0) a += 1
        const d = a * SPACING
        // they only come out of the haze once you're on the move (at rest they're all
        // further off than this), and on phones, where text spans the whole screen,
        // only the ones flying close by show
        let sc = it.scale * (1 - THREE.MathUtils.smoothstep(d, 22, 30))
        if (portrait) sc *= 1 - THREE.MathUtils.smoothstep(d, 12, 22)
        e.set(it.rot.x + it.spin.x * time, it.rot.y + it.spin.y * time, it.rot.z + it.spin.z * time)
        q.setFromEuler(e)
        p.set(base.x + it.x * dir, base.y + it.y + Math.sin(time * 0.5 + it.bob) * 0.25, base.z - d)
        s.setScalar(Math.max(0.0001, sc))
        m4.compose(p, q, s)
        mesh.setMatrixAt(i, m4)
      })
      mesh.count = list.length
      mesh.instanceMatrix.needsUpdate = true
    })
  }
  useLayoutEffect(() => place(0))
  useFrame((state) => place(state.clock.elapsedTime))

  useLayoutEffect(() => () => kinds.forEach((k) => k.geo.dispose()), [kinds])

  return (
    <>
      {kinds.map((k, i) => (
        <instancedMesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m
          }}
          args={[k.geo, undefined, Math.max(1, items[i].length)]}
          frustumCulled={false}
        >
          <meshPhysicalMaterial color={k.color} roughness={0.22} metalness={0.05} clearcoat={1} clearcoatRoughness={0.12} iridescence={0.35} iridescenceIOR={1.4} />
        </instancedMesh>
      ))}
    </>
  )
}
