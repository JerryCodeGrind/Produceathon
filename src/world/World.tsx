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

/**
 * The portal between two sections. While the next section's top travels from
 * the bottom of the screen (OPEN_FROM) to near the top (OPEN_TO), a hole opens
 * over the current scene and grows until the next dimension fills the screen.
 */
const OPEN_FROM = 1
const OPEN_TO = 0.15

/** The root group of each mounted station, so the renderer can draw one at a time. */
const roots = new Map<number, THREE.Group>()

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** A quad that covers the screen whatever the camera, for backdrops and the portal. */
function screenQuad(material: THREE.Material) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  m.frustumCulled = false
  return m
}
const QUAD_VERTEX = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }'

/** The page side of the portal: the outgoing section gets a hole, the incoming one shows only inside it. */
function circlePath(x: number, y: number, r: number) {
  return `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`
}
function scaleContent(el: HTMLElement, left: number, top: number, cx: number, cy: number, s: number) {
  for (const c of Array.from(el.children) as HTMLElement[]) {
    if (s === 1) {
      c.style.transform = ''
      c.style.transformOrigin = ''
      continue
    }
    c.style.transformOrigin = `${cx - left - c.offsetLeft}px ${cy - top - c.offsetTop}px`
    c.style.transform = `scale(${s.toFixed(4)})`
  }
}
function clearPortal(el: HTMLElement) {
  el.style.clipPath = ''
  scaleContent(el, 0, 0, 0, 0, 1)
}
/** Scroll position → which dimension is on screen, and how far the portal to the next one has opened. */
function Rig({ found, reduced }: { found: Found[]; reduced: boolean }) {
  const { camera, scene } = useThree()
  const colors = useMemo(() => found.map((f) => new THREE.Color(STATIONS[f.name].bg)), [found])
  const parallax = useRef(new THREE.Vector2())
  const key = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const look = useMemo(() => new THREE.Vector3(), [])
  const buffer = useMemo(() => new THREE.Vector2(), [])
  const view = useRef({ i0: 0, i1: 0, e: 0, r: 0, cx: 0, cy: 0, open: false, portrait: false })
  const styled = useRef<HTMLElement[]>([])
  const navTone = useRef('')

  const fog = useMemo(() => new THREE.Fog('#F4F3F0', 22, 60), [])
  useEffect(() => {
    scene.background = null
    scene.fog = fog
    return () => {
      scene.fog = null
    }
  }, [scene, fog])

  // each dimension's colour, painted behind everything in it
  const backdrop = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color('#F4F3F0') } },
        vertexShader: QUAD_VERTEX,
        fragmentShader: `
          uniform vec3 uColor;
          void main() {
            gl_FragColor = vec4(uColor, 1.0);
            #include <colorspace_fragment>
          }
        `,
        depthTest: false,
        depthWrite: false,
      }),
    [],
  )

  // the portal itself: a circle in the stencil buffer, then a glowing violet rim
  const fx = useMemo(() => {
    const circle = { uCenter: { value: new THREE.Vector2() }, uR: { value: 0 } }
    const mask = new THREE.ShaderMaterial({
      uniforms: circle,
      vertexShader: QUAD_VERTEX,
      fragmentShader: `
        uniform vec2 uCenter;
        uniform float uR;
        void main() {
          if (distance(gl_FragCoord.xy, uCenter) > uR) discard;
          gl_FragColor = vec4(0.0);
        }
      `,
      colorWrite: false,
      depthTest: false,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilZPass: THREE.ReplaceStencilOp,
    })
    const rim = new THREE.ShaderMaterial({
      uniforms: { ...circle, uPx: { value: 1 }, uFade: { value: 1 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(VIOLET) } },
      vertexShader: QUAD_VERTEX,
      fragmentShader: `
        uniform vec2 uCenter;
        uniform float uR;
        uniform float uPx;
        uniform float uFade;
        uniform float uTime;
        uniform vec3 uColor;
        void main() {
          vec2 d2 = gl_FragCoord.xy - uCenter;
          float d = (length(d2) - uR) / uPx;
          float a = atan(d2.y, d2.x);
          // a little shimmer running round the edge
          float shimmer = 0.75 + 0.25 * sin(a * 7.0 + uTime * 2.2) * sin(a * 3.0 - uTime * 1.3);
          float line = 1.0 - smoothstep(1.2, 2.6, abs(d));
          float outer = d > 0.0 ? exp(-d / 22.0) * 0.32 : 0.0;
          float inner = d < 0.0 ? exp(d / 34.0) * 0.22 : 0.0;
          float alpha = clamp(line + (outer + inner) * shimmer, 0.0, 1.0) * uFade;
          gl_FragColor = vec4(uColor, alpha);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
    const maskScene = new THREE.Scene()
    maskScene.add(screenQuad(mask))
    const rimScene = new THREE.Scene()
    rimScene.add(screenQuad(rim))
    return { circle, rim, mask, maskScene, rimScene, cam: new THREE.OrthographicCamera() }
  }, [])
  const backdropQuad = useMemo(() => screenQuad(backdrop), [backdrop])
  useEffect(
    () => () => {
      backdrop.dispose()
      fx.mask.dispose()
      fx.rim.dispose()
    },
    [backdrop, fx],
  )

  // 1. read the page: which two sections, and how open the portal is
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const n = found.length

    let t = 0
    const tops: number[] = [0]
    for (let i = 1; i < n; i++) {
      const top = found[i].el.getBoundingClientRect().top
      tops.push(top)
      t += clamp01((vh * OPEN_FROM - top) / (vh * (OPEN_FROM - OPEN_TO)))
    }
    live.t = live.target = t
    live.count = Math.max(1, n)

    const i0 = Math.max(0, Math.min(n - 1, Math.floor(t)))
    const i1 = Math.min(Math.max(0, n - 1), i0 + 1)
    const p = t - i0
    // the hole opens over the 3D scene, right of the text, on wide screens. On
    // phones the text is full width, so it opens at the seam between the two sections.
    const portrait = vw / vh < 0.9
    const cx = portrait ? vw * 0.5 : vw * 0.72
    const cy = portrait ? Math.min(vh, Math.max(0, tops[i1] ?? vh)) : vh * 0.5
    const rmax = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) + 80
    // starts as a pinhole, then blooms
    const e = p * p
    const r = e * rmax
    const open = n > 1 && i1 !== i0 && r > 0.5
    view.current = { i0, i1, e, r, cx, cy, open, portrait }

    // the camera leans a little toward the mouse
    if (!reduced) {
      const k = 1 - Math.exp(-dt * 3)
      parallax.current.x += (-state.pointer.x * 0.35 - parallax.current.x) * k
      parallax.current.y += (state.pointer.y * 0.3 - parallax.current.y) * k
    }

    // the page: cut the hole in the outgoing section, show the incoming one only inside it,
    // and move both a little as if flying forward through it
    const out = open ? found[i0].el : null
    const into = open ? found[i1].el : null
    for (const el of styled.current) if (el !== out && el !== into) clearPortal(el)
    styled.current = out && into ? [out, into] : []
    if (out && into) {
      const ra = out.getBoundingClientRect()
      out.style.clipPath = `path(evenodd, "M -99999 -99999 H 99999 V 99999 H -99999 Z ${circlePath(cx - ra.left, cy - ra.top, r)}")`
      // (gentler on phones, where the scene sits right under the headline)
      const k = reduced ? 0 : portrait ? 0.4 : 1
      scaleContent(out, ra.left, ra.top, cx, cy, 1 + 0.07 * e * k)
      const rb = into.getBoundingClientRect()
      into.style.clipPath = `circle(${r}px at ${cx - rb.left}px ${cy - rb.top}px)`
      scaleContent(into, rb.left, rb.top, cx, cy, 1 - 0.1 * (1 - e) * k)
    }

    // the nav stays in the current dimension's colours until the portal has
    // grown past all of it, so its text is always readable
    const nav = document.querySelector<HTMLElement>('.nav')
    if (nav && n) {
      const nb = nav.getBoundingClientRect().bottom
      const reach = Math.max(Math.hypot(cx, cy), Math.hypot(vw - cx, cy), Math.hypot(cx, cy - nb), Math.hypot(vw - cx, cy - nb))
      const under = open && r >= reach ? i1 : i0
      const tone = STATIONS[found[under].name].bg
      if (tone !== navTone.current) {
        navTone.current = tone
        nav.style.setProperty('--world-bg', tone)
        nav.classList.toggle('is-dark', colors[under].getHSL(hsl, THREE.SRGBColorSpace).l < 0.4)
      }
    }
  })

  // clean the page up when the stations change (route change)
  useEffect(
    () => () => {
      for (const el of styled.current) clearPortal(el)
      styled.current = []
      navTone.current = ''
    },
    [found],
  )

  // 2. draw: the current dimension, and while a portal is open, the next one inside it
  useFrame((state) => {
    const { gl } = state
    const v = view.current
    const cam = camera as THREE.PerspectiveCamera
    const n = found.length

    /** put the camera (and the lights that travel with it) at a station */
    const place = (i: number, mode: 'rest' | 'out' | 'in') => {
      look.copy(stationPos(i))
      let z = CAM_DIST
      let fov = FOV
      // on phones each scene sits in a slot under its headline, so it doesn't fly
      const fly = !reduced && !v.portrait
      if (fly && mode === 'out') z -= v.e * 3.5
      if (fly && mode === 'in') {
        // the next dimension starts far off and wide, and rushes in as the portal opens
        z += (1 - v.e) * 14
        fov += (1 - v.e) * 12
      }
      cam.position.set(look.x + parallax.current.x, look.y + parallax.current.y, look.z + z)
      cam.lookAt(look)
      cam.fov = fov
      if (mode === 'rest' || !fly) {
        cam.clearViewOffset()
      } else {
        // zoom about the portal's centre rather than the middle of the screen
        const w = window.innerWidth
        const h = window.innerHeight
        const zoom = (CAM_DIST / z) * (Math.tan((FOV * Math.PI) / 360) / Math.tan((fov * Math.PI) / 360))
        const dx = (1 - zoom) * (v.cx - w / 2)
        const dy = (1 - zoom) * (v.cy - h / 2)
        cam.setViewOffset(w, h, -dx, -dy, w, h)
      }
      cam.updateProjectionMatrix()
      if (key.current) {
        key.current.position.set(cam.position.x - 5, cam.position.y + 7, cam.position.z)
        key.current.target.position.copy(look)
        key.current.target.updateMatrixWorld()
      }
      if (fill.current) {
        fill.current.position.set(cam.position.x + 8, cam.position.y - 2, cam.position.z - 6)
        fill.current.target.position.copy(look)
        fill.current.target.updateMatrixWorld()
      }
      if (colors[i]) {
        backdrop.uniforms.uColor.value.copy(colors[i])
        fog.color.copy(colors[i])
      }
    }
    // draw one station at a time (React's own visibility is put back afterwards)
    const was: [THREE.Group, boolean][] = []
    roots.forEach((g) => was.push([g, g.visible]))
    const only = (i: number) => roots.forEach((g, j) => (g.visible = j === i))

    if (!v.open || !n) {
      place(v.i0, 'rest')
      only(v.i0)
      gl.render(scene, camera)
    } else {
      gl.getDrawingBufferSize(buffer)
      const px = buffer.y / window.innerHeight
      fx.circle.uCenter.value.set(v.cx * px, (window.innerHeight - v.cy) * px)
      fx.circle.uR.value = v.r * px
      fx.rim.uniforms.uPx.value = px
      fx.rim.uniforms.uFade.value = Math.min(1, v.r / 40)
      fx.rim.uniforms.uTime.value = state.clock.elapsedTime

      gl.autoClear = false
      gl.clear(true, true, true)
      // this dimension
      place(v.i0, 'out')
      only(v.i0)
      gl.render(scene, camera)
      // the hole
      gl.clearDepth()
      gl.render(fx.maskScene, fx.cam)
      // the next dimension, only inside the hole
      place(v.i1, 'in')
      only(v.i1)
      scene.traverse(stencilOn)
      gl.render(scene, camera)
      scene.traverse(stencilOff)
      // the rim
      gl.render(fx.rimScene, fx.cam)
      gl.autoClear = true
    }
    for (const [g, vis] of was) g.visible = vis
    // leave the camera at whichever dimension is in charge, for clicks and drags
    place(v.open && v.e > 0.5 ? v.i1 : v.i0, 'rest')
  }, 1)

  return (
    <>
      <primitive object={backdropQuad} renderOrder={-1000} />
      <ambientLight intensity={0.9} />
      <directionalLight ref={key} intensity={1.6} />
      <directionalLight ref={fill} intensity={0.6} />
    </>
  )
}

/** While the next dimension is drawn, everything is limited to the portal's circle in the stencil buffer. */
function forEachMaterial(o: THREE.Object3D, fn: (m: THREE.Material) => void) {
  const m = (o as THREE.Mesh).material
  if (!m) return
  if (Array.isArray(m)) m.forEach(fn)
  else fn(m)
}
const stencilOn = (o: THREE.Object3D) =>
  forEachMaterial(o, (m) => {
    m.stencilWrite = true
    m.stencilWriteMask = 0
    m.stencilRef = 1
    m.stencilFunc = THREE.EqualStencilFunc
  })
const stencilOff = (o: THREE.Object3D) =>
  forEachMaterial(o, (m) => {
    m.stencilWrite = false
    m.stencilWriteMask = 0xff
    m.stencilRef = 0
    m.stencilFunc = THREE.AlwaysStencilFunc
  })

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
          <group
            key={`${f.name}-${i}`}
            ref={(g) => {
              if (g) roots.set(i, g)
              else roots.delete(i)
            }}
            position={stationPos(i)}
            visible={near}
          >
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
      gl={{ antialias: true, stencil: true, powerPreference: 'high-performance' }}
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
      <Dust count={found.length} reduced={reduced} />
    </Canvas>
  )
}
