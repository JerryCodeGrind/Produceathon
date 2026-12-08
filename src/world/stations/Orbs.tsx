import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../../audio'
import { useFrameSize, VIOLET } from '../frame'
import type { StationProps } from '../World'

const N = 36
const PALETTE = ['#6A4CFF', '#8E76FF', '#A996FF', '#C7BAFF', '#E2DBFF', '#FBFBF9', '#D9D6D0']

const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const s = new THREE.Vector3()
const p = new THREE.Vector3()
const ray = new THREE.Raycaster()
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
const hit = new THREE.Vector3()

/**
 * FAQ (and the 404): soft bubbles that drift around and scatter away from the
 * mouse, then float back. Push one hard enough and it pops a note.
 */
export default function Orbs({ near }: StationProps) {
  const f = useFrameSize()
  const mesh = useRef<THREE.InstancedMesh>(null)
  const group = useRef<THREE.Group>(null)
  const { camera } = useThree()
  const orbs = useMemo(() => {
    let seed = 11
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    // keep the space behind the headline clear (top left on wide screens, the top on phones)
    const clear = (x: number, y: number) => (f.portrait ? y > -0.1 : x < 0.2 && x > -0.9 && y > -0.55 && y < 0.8)
    return Array.from({ length: N }, () => {
      let x = 0
      let y = 0
      do {
        x = (rnd() - 0.5) * 2
        y = (rnd() - 0.5) * 2
      } while (clear(x, y))
      const home = new THREE.Vector3(x, y, -rnd() * 4)
      return { home, pos: home.clone(), vel: new THREE.Vector3(), r: 0.1 + rnd() ** 2 * 0.45, phase: rnd() * 6, color: PALETTE[Math.floor(rnd() * PALETTE.length)], cool: 0 }
    })
  }, [f.portrait])

  useEffect(() => {
    const m = mesh.current
    if (!m) return
    const c = new THREE.Color()
    orbs.forEach((o, i) => m.setColorAt(i, c.set(o.color)))
    m.instanceColor!.needsUpdate = true
  }, [orbs])

  useFrame((state, rawDt) => {
    const m = mesh.current
    const g = group.current
    if (!m || !g || !near) return
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime
    // the mouse, on the plane of the orbs, in the group's space
    ray.setFromCamera(state.pointer, camera)
    plane.constant = -g.getWorldPosition(p).z
    const has = ray.ray.intersectPlane(plane, hit)
    if (has) g.worldToLocal(hit)
    const spreadX = f.hw * (f.portrait ? 0.9 : 1.05)
    const spreadY = f.hh * 0.95
    const now = performance.now()
    orbs.forEach((o, i) => {
      const hx = o.home.x * spreadX + Math.sin(t * 0.3 + o.phase) * 0.3
      const hy = o.home.y * spreadY + Math.cos(t * 0.25 + o.phase) * 0.25
      o.vel.x += (hx - o.pos.x) * 1.4 * dt
      o.vel.y += (hy - o.pos.y) * 1.4 * dt
      o.vel.z += (o.home.z - o.pos.z) * 1.4 * dt
      if (has) {
        const dx = o.pos.x - hit.x
        const dy = o.pos.y - hit.y
        const d2 = dx * dx + dy * dy
        const reach = 1.3 + o.r
        if (d2 < reach * reach) {
          const d = Math.sqrt(d2) + 1e-4
          const push = (1 - d / reach) * 26 * dt
          o.vel.x += (dx / d) * push
          o.vel.y += (dy / d) * push
          if (push > 0.32 && now > o.cool && o.r > 0.3) {
            o.cool = now + 900
            audio.play('pluck', 0.25 + o.r * 0.5)
          }
        }
      }
      o.vel.multiplyScalar(Math.exp(-dt * 1.8))
      o.pos.addScaledVector(o.vel, dt)
      const breathe = 1 + Math.sin(t * 1.2 + o.phase) * 0.04
      p.copy(o.pos)
      s.setScalar(o.r * breathe)
      m4.compose(p, q, s)
      m.setMatrixAt(i, m4)
    })
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={group} position={[0, 0, -2]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, N]} frustumCulled={false}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshPhysicalMaterial roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.2} sheen={0.6} sheenColor={VIOLET} />
      </instancedMesh>
    </group>
  )
}
