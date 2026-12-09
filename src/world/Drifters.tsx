import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { usePath } from './path'
import { live } from './store'

const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const s = new THREE.Vector3()
const p = new THREE.Vector3()
const v = new THREE.Vector3()

type Item = { pos: THREE.Vector3; rot: THREE.Euler; spin: THREE.Vector3; scale: number; bob: number }

/**
 * Glossy shapes floating along the flight path between sections: rings,
 * gems, pills and tiny records. Far away (and faded by the fog) while you
 * read, they sweep past the camera as you scroll from one section to the next.
 */
export default function Drifters({ count }: { count: number }) {
  const path = usePath(count)
  const kinds = useMemo(
    () => [
      { geo: new THREE.TorusGeometry(0.62, 0.2, 24, 64), color: '#6A4CFF', n: 3 },
      { geo: new THREE.IcosahedronGeometry(0.62, 0), color: '#FBFBF9', n: 3 },
      { geo: new THREE.CapsuleGeometry(0.28, 0.8, 8, 20), color: '#A996FF', n: 3 },
      { geo: new THREE.CylinderGeometry(0.75, 0.75, 0.07, 48), color: '#16151C', n: 2 },
    ],
    [],
  )
  const items = useMemo(() => {
    if (!path) return kinds.map(() => [] as Item[])
    let seed = 41
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const segments = Math.max(1, count - 1)
    return kinds.map((k) => {
      const out: Item[] = []
      for (let seg = 0; seg < segments; seg++) {
        for (let j = 0; j < k.n; j++) {
          // somewhere along the stretch between two stations, off to one side of the path
          const u = (seg + 0.3 + rnd() * 0.62) / segments
          const pos = path.cam.getPoint(u)
          const a = rnd() * Math.PI * 2
          const r = 3.2 + rnd() * 5
          pos.x += Math.cos(a) * r * 1.3
          pos.y += Math.sin(a) * r * 0.75
          pos.z -= 4 + rnd() * 8
          out.push({
            pos,
            rot: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
            spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.6),
            scale: 0.6 + rnd() * 1.1,
            bob: rnd() * 6,
          })
        }
      }
      return out
    })
  }, [path, count, kinds])

  const meshes = useRef<(THREE.InstancedMesh | null)[]>([])
  const camera = useThree((st) => st.camera)
  const size = useThree((st) => st.size)
  const shown = useRef<number[][]>([])
  const place = (t: number, dt = 0) => {
    // while you read, keep them off the text (the left of the screen, or all of it on
    // phones); while you scroll between sections they're everywhere
    const frac = live.t - Math.floor(live.t)
    const flying = Math.sin(Math.PI * Math.min(1, frac * 1.15))
    const portrait = size.width / size.height < 0.9
    items.forEach((list, k) => {
      const mesh = meshes.current[k]
      if (!mesh) return
      shown.current[k] ??= []
      list.forEach((it, i) => {
        e.set(it.rot.x + it.spin.x * t, it.rot.y + it.spin.y * t, it.rot.z + it.spin.z * t)
        q.setFromEuler(e)
        p.copy(it.pos)
        p.y += Math.sin(t * 0.5 + it.bob) * 0.3
        v.copy(p).project(camera)
        const clear = portrait ? 0 : THREE.MathUtils.smoothstep(v.x, 0.02, 0.3)
        const want = Math.max(flying, clear)
        const was = shown.current[k][i] ?? want
        const now = dt ? was + (want - was) * (1 - Math.exp(-dt * 6)) : want
        shown.current[k][i] = now
        s.setScalar(it.scale * now)
        m4.compose(p, q, s)
        mesh.setMatrixAt(i, m4)
      })
      mesh.count = list.length
      mesh.instanceMatrix.needsUpdate = true
    })
  }
  useLayoutEffect(() => place(0))
  useFrame((state, dt) => place(state.clock.elapsedTime, Math.min(dt, 0.05)))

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
          <meshPhysicalMaterial color={k.color} roughness={0.18} metalness={0.1} clearcoat={1} clearcoatRoughness={0.1} iridescence={0.5} iridescenceIOR={1.4} />
        </instancedMesh>
      ))}
    </>
  )
}
