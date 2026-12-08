'use client'

import { Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { usePathname } from 'next/navigation'
import * as THREE from 'three'
import { live } from './store'
import { CAM_DIST, FOV, VIOLET, useFrameSize } from './frame'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import Studio from './stations/Studio'
import Waves from './stations/Waves'
import Dial from './stations/Dial'
import Turntable from './stations/Turntable'
import Awards from './stations/Awards'
import VenueStation from './stations/VenueStation'
import Portrait from './stations/Portrait'
import Orbs from './stations/Orbs'
import Needle from './stations/Needle'

export type StationProps = { index: number; near: boolean }

/**
 * Every page section with a `data-station` attribute gets one of these
 * "dimensions" behind it. The camera flies from one to the next as you scroll.
 */
const STATIONS: Record<string, { C: ComponentType<StationProps>; bg: string }> = {
  studio: { C: Studio, bg: '#F4F3F0' },
  waves: { C: Waves, bg: '#EEECF6' },
  dial: { C: Dial, bg: '#F4F3F0' },
  turntable: { C: Turntable, bg: '#121117' },
  awards: { C: Awards, bg: '#F3F1EB' },
  venue: { C: VenueStation, bg: '#F1EFEC' },
  portrait: { C: Portrait, bg: '#EEECF6' },
  orbs: { C: Orbs, bg: '#F4F3F0' },
  needle: { C: Needle, bg: '#F4F3F0' },
}

const SPACING = 64

/** Station 0 sits at the origin; the rest wind off into the distance. */
function stationPos(i: number) {
  if (i === 0) return new THREE.Vector3(0, 0, 0)
  return new THREE.Vector3(Math.sin(i * 1.7) * 10, Math.cos(i * 1.1) * 4 - 1, -i * SPACING)
}

type Found = { name: string; el: HTMLElement }

const hsl = { h: 0, s: 0, l: 0 }

/** The stations on the current page, in order, read from the DOM. */
function useFound(): Found[] {
  const pathname = usePathname()
  const [found, setFound] = useState<Found[]>([])
  useEffect(() => {
    const read = () => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('[data-station]')).filter(
        (el) => STATIONS[el.dataset.station ?? ''],
      )
      setFound((prev) =>
        prev.length === els.length && prev.every((p, i) => p.el === els[i])
          ? prev
          : els.map((el) => ({ name: el.dataset.station!, el })),
      )
    }
    read()
    // the new page can take a moment to render after a route change
    const id = window.setInterval(read, 400)
    const stop = window.setTimeout(() => window.clearInterval(id), 4000)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(stop)
    }
  }, [pathname])
  return found
}

function usePath(count: number) {
  return useMemo(() => {
    const look = Array.from({ length: Math.max(1, count) }, (_, i) => stationPos(i))
    if (look.length < 2) return null
    const cam = look.map((p) => p.clone().add(new THREE.Vector3(0, 0, CAM_DIST)))
    return { look: new THREE.CatmullRomCurve3(look), cam: new THREE.CatmullRomCurve3(cam) }
  }, [count])
}

/** Scroll position → camera position, plus the lens warp and the colour of each dimension. */
function Rig({ found, reduced }: { found: Found[]; reduced: boolean }) {
  const { camera, scene } = useThree()
  const path = usePath(found.length)
  const colors = useMemo(() => found.map((f) => new THREE.Color(STATIONS[f.name].bg)), [found])
  const look = useMemo(() => new THREE.Vector3(), [])
  const bg = useMemo(() => new THREE.Color('#F4F3F0'), [])
  const parallax = useRef(new THREE.Vector2())
  const key = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const snap = useRef(true)

  useEffect(() => {
    scene.background = null
    scene.fog = new THREE.Fog(bg, 22, 60)
    snap.current = true
  }, [scene, bg, found])

  // Each section's colour is painted exactly behind that section, so a dark
  // section's light text is never on a light backdrop (or the other way round).
  const bands = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTop: { value: new THREE.Color('#F4F3F0') },
          uBottom: { value: new THREE.Color('#F4F3F0') },
          uEdge: { value: 1e6 },
          uHeight: { value: 1 },
        },
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uBottom;
          uniform float uEdge;
          uniform float uHeight;
          void main() {
            float fromTop = uHeight - gl_FragCoord.y;
            gl_FragColor = vec4(fromTop < uEdge ? uTop : uBottom, 1.0);
            #include <colorspace_fragment>
          }
        `,
        depthTest: false,
        depthWrite: false,
      }),
    [],
  )
  useEffect(() => () => bands.dispose(), [bands])
  const buffer = useMemo(() => new THREE.Vector2(), [])
  const navTone = useRef('')

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const vh = window.innerHeight
    const n = found.length

    // each section after the first pulls the camera one station forward
    // while its top travels from near the bottom of the screen to near the top
    let target = 0
    for (let i = 1; i < n; i++) {
      const top = found[i].el.getBoundingClientRect().top
      const f = Math.min(1, Math.max(0, (vh * 0.92 - top) / (vh * 0.62)))
      target += f * f * (3 - 2 * f)
    }
    live.target = target
    live.count = Math.max(1, n)
    if (snap.current) {
      live.t = target
      snap.current = false
    } else {
      live.t += (target - live.t) * (1 - Math.exp(-dt * (reduced ? 14 : 4)))
    }

    const u = n > 1 ? live.t / (n - 1) : 0
    if (path) {
      path.cam.getPoint(u, camera.position)
      path.look.getPoint(u, look)
    } else {
      camera.position.set(0, 0, CAM_DIST)
      look.set(0, 0, 0)
    }

    // the camera leans a little toward the mouse
    if (!reduced) {
      const k = 1 - Math.exp(-dt * 3)
      parallax.current.x += (-state.pointer.x * 0.35 - parallax.current.x) * k
      parallax.current.y += (state.pointer.y * 0.3 - parallax.current.y) * k
      camera.position.x += parallax.current.x
      camera.position.y += parallax.current.y
    }
    camera.lookAt(look)

    // mid-flight the lens widens, which reads as a warp between dimensions
    const frac = live.t - Math.floor(live.t)
    const warp = reduced ? 0 : Math.sin(Math.PI * frac) ** 2
    const cam = camera as THREE.PerspectiveCamera
    const fov = FOV + warp * 18
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }

    // fog fades between the two nearest dimensions
    if (colors.length) {
      const i0 = Math.min(n - 1, Math.floor(live.t))
      const i1 = Math.min(n - 1, i0 + 1)
      bg.copy(colors[i0]).lerp(colors[i1], frac)
      ;(scene.fog as THREE.Fog | null)?.color.copy(bg)

      // the backdrop: the colour of the section at the top of the screen,
      // then the next section's colour from where that one starts
      let top = n - 1
      for (let i = 0; i < n; i++) {
        if (found[i].el.getBoundingClientRect().bottom > 0) {
          top = i
          break
        }
      }
      const next = Math.min(n - 1, top + 1)
      const edge = top === next ? 1e6 : found[next].el.getBoundingClientRect().top
      state.gl.getDrawingBufferSize(buffer)
      const scale = buffer.y / vh
      bands.uniforms.uTop.value.copy(colors[top])
      bands.uniforms.uBottom.value.copy(colors[next])
      bands.uniforms.uEdge.value = edge * scale
      bands.uniforms.uHeight.value = buffer.y

      // the nav takes the colour of the section just under its bottom edge
      const nav = document.querySelector<HTMLElement>('.nav')
      if (nav) {
        const line = nav.getBoundingClientRect().bottom
        let under = n - 1
        for (let i = 0; i < n; i++) {
          if (found[i].el.getBoundingClientRect().bottom > line) {
            under = i
            break
          }
        }
        const tone = STATIONS[found[under].name].bg
        if (tone !== navTone.current) {
          navTone.current = tone
          nav.style.setProperty('--world-bg', tone)
          nav.classList.toggle('is-dark', colors[under].getHSL(hsl, THREE.SRGBColorSpace).l < 0.4)
        }
      }
    }

    // the lights travel with the camera so every station is lit the same way
    if (key.current) {
      key.current.position.set(camera.position.x - 5, camera.position.y + 7, camera.position.z)
      key.current.target.position.copy(look)
      key.current.target.updateMatrixWorld()
    }
    if (fill.current) {
      fill.current.position.set(camera.position.x + 8, camera.position.y - 2, camera.position.z - 6)
      fill.current.target.position.copy(look)
      fill.current.target.updateMatrixWorld()
    }
  })

  return (
    <>
      <mesh material={bands} renderOrder={-1000} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <ambientLight intensity={0.9} />
      <directionalLight ref={key} intensity={1.6} />
      <directionalLight ref={fill} intensity={0.6} />
    </>
  )
}

/** Mount each station shortly before the camera gets there; draw only the nearby ones. */
function Stations({ found }: { found: Found[] }) {
  const [masks, setMasks] = useState({ mounted: 1, near: 1 })
  const ref = useRef(masks)
  const frame = useFrameSize()
  const lifts = useRef<(THREE.Group | null)[]>([])
  const slots = useMemo(() => found.map((f) => f.el.querySelector<HTMLElement>('.stage__art')), [found])
  useEffect(() => {
    ref.current = { mounted: 1, near: 1 }
    setMasks(ref.current)
  }, [found])
  useFrame(() => {
    // on tall screens a scene sits in its section's .stage__art slot and scrolls with the page
    const vh = window.innerHeight
    slots.forEach((slot, i) => {
      const g = lifts.current[i]
      if (!g) return
      let y = 0
      if (frame.portrait && slot) {
        const r = slot.getBoundingClientRect()
        if (r.height > 0) y = (0.5 - (r.top + r.height / 2) / vh) * 2 * frame.hh
      }
      g.position.y = y
    })

    let near = 0
    let mounted = ref.current.mounted
    for (let i = 0; i < found.length; i++) {
      const d = Math.abs(live.t - i)
      if (d < 1.1) near |= 1 << i
      if (d < 1.7) mounted |= 1 << i
    }
    if (near !== ref.current.near || mounted !== ref.current.mounted) {
      ref.current = { near, mounted }
      setMasks(ref.current)
    }
  })
  return (
    <>
      {found.map((f, i) => {
        if (!(masks.mounted & (1 << i))) return null
        const { C } = STATIONS[f.name]
        const near = !!(masks.near & (1 << i))
        return (
          <group key={`${f.name}-${i}`} position={stationPos(i)} visible={near}>
            <group
              ref={(g) => {
                lifts.current[i] = g
              }}
            >
              <Suspense fallback={null}>
                <C index={i} near={near} />
              </Suspense>
            </group>
          </group>
        )
      })}
    </>
  )
}

/** A thin violet ring between every pair of dimensions; the camera flies through each one. */
function Portals({ count }: { count: number }) {
  const path = usePath(count)
  const rings = useMemo(() => {
    if (!path) return []
    return Array.from({ length: count - 1 }, (_, i) => {
      const u = (i + 0.5) / (count - 1)
      const pos = path.cam.getPoint(u)
      const tangent = path.cam.getTangent(u)
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent.negate())
      return { pos, q, at: i + 0.5 }
    })
  }, [path, count])
  const group = useRef<THREE.Group>(null)
  useFrame((state) => {
    group.current?.children.forEach((c, i) => {
      // only show a ring while flying through it, so it never sits behind the text
      const d = Math.abs(live.t - rings[i].at)
      const fade = Math.min(1, Math.max(0, 1 - (d - 0.12) / 0.3))
      c.visible = fade > 0.001
      if (!c.visible) return
      c.rotateZ(0.002)
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.3 + i) * 0.02
      c.scale.setScalar(s)
      c.children.forEach((m) => {
        const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial
        mat.opacity = fade * (m.userData.alpha as number)
      })
    })
  })
  return (
    <group ref={group}>
      {rings.map((r, i) => (
        <group key={i} position={r.pos} quaternion={r.q}>
          <mesh userData={{ alpha: 1 }}>
            <torusGeometry args={[6.2, 0.04, 12, 160]} />
            <meshBasicMaterial color={VIOLET} transparent toneMapped={false} />
          </mesh>
          <mesh userData={{ alpha: 0.45 }}>
            <torusGeometry args={[6.7, 0.012, 8, 160]} />
            <meshBasicMaterial color={VIOLET} transparent toneMapped={false} />
          </mesh>
          <mesh userData={{ alpha: 0.05 }}>
            <ringGeometry args={[0, 6.2, 96]} />
            <meshBasicMaterial color={VIOLET} transparent depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Specks of dust along the whole path, so flying between dimensions feels like motion. */
function Dust({ count, reduced }: { count: number; reduced: boolean }) {
  const path = usePath(count)
  const geom = useMemo(() => {
    const N = 900 + count * 160
    const arr = new Float32Array(N * 3)
    const p = new THREE.Vector3()
    for (let k = 0; k < N; k++) {
      if (path) path.cam.getPoint(Math.random(), p)
      else p.set(0, 0, CAM_DIST)
      const a = Math.random() * Math.PI * 2
      const r = 3 + Math.random() * 13
      arr[k * 3] = p.x + Math.cos(a) * r
      arr[k * 3 + 1] = p.y + Math.sin(a) * r * 0.7
      arr[k * 3 + 2] = p.z - CAM_DIST + (Math.random() - 0.5) * 22
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [path, count])
  const pts = useRef<THREE.Points>(null)
  useFrame((_, dt) => {
    if (!reduced && pts.current) pts.current.rotation.z += dt * 0.004
  })
  return (
    <points ref={pts} geometry={geom}>
      <pointsMaterial color={VIOLET} size={0.05} sizeAttenuation transparent opacity={0.5} depthWrite={false} />
    </points>
  )
}

export default function World() {
  const found = useFound()
  const reduced = usePrefersReducedMotion()
  const [source, setSource] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setSource(document.body)
    return () => document.documentElement.classList.remove('has-world')
  }, [])
  if (!source) return null

  return (
    <Canvas
      className="world"
      eventSource={source}
      eventPrefix="client"
      shadows="variance"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, CAM_DIST], fov: FOV, near: 0.1, far: 140 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        // neutral tone mapping keeps the violet violet
        gl.toneMapping = THREE.NeutralToneMapping
        // sections that paint their own backdrop until now can go see-through
        document.documentElement.classList.add('has-world')
      }}
    >
      <Rig found={found} reduced={reduced} />
      <Suspense fallback={null}>
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.4} position={[0, 7, 2]} rotation-x={Math.PI / 2} scale={[14, 6, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.6} position={[-8, 1, 4]} rotation-y={Math.PI / 2} scale={[8, 6, 1]} color="#f6f2ff" />
          <Lightformer form="rect" intensity={1.2} position={[8, 0, 3]} rotation-y={-Math.PI / 2} scale={[6, 6, 1]} color="#eef1ff" />
          <Lightformer form="rect" intensity={0.6} position={[0, -6, 2]} rotation-x={-Math.PI / 2} scale={[14, 6, 1]} color="#f4f3f0" />
        </Environment>
      </Suspense>
      <Stations found={found} />
      <Portals count={found.length} />
      <Dust count={found.length} reduced={reduced} />
    </Canvas>
  )
}
