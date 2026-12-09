import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { audio } from '../../audio'
import { usePulse } from '../../three/usePulse'
import { fromUi, setPointing, useSide } from '../frame'
import type { StationProps } from '../World'

const BALLS = 9
const NOTES = ['C4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5']

const ray = new THREE.Raycaster()
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
const hit = new THREE.Vector3()
const wp = new THREE.Vector3()
const lo = new THREE.Vector3(-0.72, -0.72, -0.2)
const hi = new THREE.Vector3(0.72, 0.72, 0.2)
const idle = new THREE.Vector3()

/**
 * FAQ (and the 404): liquid metal. A handful of blobs drift around inside a
 * box and melt into each other where they meet. One of them follows the
 * mouse, so you can pull a drop out of the pool and push it back in. Click
 * for a note; the whole thing swells on the beat.
 */
export default function Orbs({ near }: StationProps) {
  const side = useSide(0.44)
  const { camera } = useThree()
  const group = useRef<THREE.Group>(null)
  const follow = useRef(new THREE.Vector3(0.4, 0.3, 0))
  const over = useRef(false)
  const swell = useRef(0)
  const kick = usePulse(['kick', 'bass'], 4)

  const paths = useMemo(() => {
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: BALLS }, () => ({
      speed: 0.25 + rnd() * 0.45,
      phase: rnd() * Math.PI * 2,
      rx: 0.25 + rnd() * 0.3,
      ry: 0.2 + rnd() * 0.3,
      rz: 0.1 + rnd() * 0.2,
    }))
  }, [])

  // three's marching cubes, fed in its own -1..1 space (drei's wrapper feeds
  // it world positions, which only works when the blob sits at the origin)
  const blob = useMemo(() => {
    const material = new THREE.MeshPhysicalMaterial({
      color: '#6A4CFF',
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      iridescence: 1,
      iridescenceIOR: 1.6,
      sheen: 0.6,
      sheenColor: new THREE.Color('#C7BAFF'),
    })
    const m = new MarchingCubes(side.portrait ? 34 : 48, material, false, false, 26000)
    m.frustumCulled = false
    m.castShadow = true
    return m
  }, [side.portrait])
  useEffect(
    () => () => {
      blob.geometry.dispose()
      ;(blob.material as THREE.Material).dispose()
    },
    [blob],
  )

  useFrame((state, rawDt) => {
    const g = group.current
    if (!g || !near) return
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime

    // where the mouse is, inside the blob's box (-1..1)
    ray.setFromCamera(state.pointer, camera)
    g.getWorldPosition(wp)
    plane.constant = -wp.z
    const has = ray.ray.intersectPlane(plane, hit)
    let inside = false
    if (has) {
      g.worldToLocal(hit)
      inside = Math.abs(hit.x) < 1.25 && Math.abs(hit.y) < 1.25
    }
    if (inside !== over.current) {
      over.current = inside
      setPointing(inside)
    }
    const goal = inside ? hit.clamp(lo, hi) : idle.set(Math.sin(t * 0.4) * 0.45, Math.cos(t * 0.33) * 0.4, 0)
    follow.current.lerp(goal, 1 - Math.exp(-dt * (inside ? 7 : 1.5)))

    blob.reset()
    const f = follow.current
    blob.addBall(0.5 + f.x * 0.5, 0.5 + f.y * 0.5, 0.5 + f.z * 0.5, 0.62, 12)
    for (let i = 1; i < BALLS; i++) {
      const p = paths[i]
      const x = Math.sin(t * p.speed + p.phase) * p.rx
      const y = Math.cos(t * p.speed * 1.3 + p.phase * 2) * p.ry
      const z = Math.sin(t * p.speed * 0.7 + p.phase * 3) * p.rz
      blob.addBall(0.5 + x * 0.5, 0.5 + y * 0.5, 0.5 + z * 0.5, 0.5, 12)
    }
    blob.update()

    swell.current = Math.max(0, swell.current - dt * 2.5)
    const s = side.s * 2.5 * (1 + swell.current * 0.08 + kick.v * 0.05)
    g.scale.setScalar(s)
    g.rotation.y = Math.sin(t * 0.2) * 0.3 + state.pointer.x * 0.15
    g.rotation.x = Math.cos(t * 0.17) * 0.15 - state.pointer.y * 0.1
  })

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (fromUi(e) || !over.current) return
    swell.current = 1
    audio.note(NOTES[Math.floor(Math.random() * NOTES.length)])
  }

  return (
    <group position={[side.x, side.y, 0]}>
      <group ref={group}>
        <primitive object={blob} />
        {/* an invisible catch-all for clicks on the pool */}
        <mesh onPointerDown={onDown} visible={false}>
          <boxGeometry args={[2.4, 2.4, 1]} />
        </mesh>
      </group>
    </group>
  )
}
