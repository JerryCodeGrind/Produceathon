import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import Deck, { ARM_START, PLATTER } from '../parts/Deck'
import LightCone from '../parts/LightCone'
import { fromUi, setGrabbing, useSide, VIOLET } from '../frame'
import { live } from '../store'
import type { StationProps } from '../World'

const RPM33 = (33.33 / 60) * Math.PI * 2
/** The floor the deck stands on, in the deck's own space. */
const FLOOR = -0.17
const R_TOP = 0.22
const R_BOTTOM = 3
const DUST = 420

// specks of dust turning slowly inside the beam, only lit where the light is
const DUST_VERTEX = /* glsl */ `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform float uHeight;
  uniform float uViewH;
  varying float vAlpha;
  void main() {
    float h = fract(aSeed.x + uTime * (0.004 + aSeed.z * 0.01));
    float r = mix(${R_BOTTOM.toFixed(2)}, ${R_TOP.toFixed(2)}, h) * sqrt(aSeed.z) * 0.9;
    float a = aSeed.y * 6.28318 + uTime * 0.06 * (aSeed.z - 0.4);
    vec3 p = vec3(cos(a) * r, ${FLOOR.toFixed(2)} + 0.15 + h * uHeight, sin(a) * r);
    p.x += sin(uTime * 0.3 + aSeed.y * 9.0) * 0.05;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = max(0.5, -mv.z);
    gl_PointSize = min(0.032 * (0.6 + aSeed.y * 0.8) * uViewH / depth, 6.0);
    float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed.y * 1.6) + aSeed.x * 20.0);
    vAlpha = twinkle * smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.55, 0.9, h));
  }
`

const DUST_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(uColor, uOpacity * vAlpha * smoothstep(0.5, 0.0, d));
    #include <colorspace_fragment>
  }
`

// the pool of light where the beam hits the floor
const POOL_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float a = pow(max(0.0, 1.0 - r), 2.2);
    gl_FragColor = vec4(uColor, uOpacity * a);
    #include <colorspace_fragment>
  }
`
const POOL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * A spotlight from above: a soft cone of light with drifting shafts, dust
 * turning inside it, a pool of light on the floor and a real soft shadow
 * under the deck.
 */
function Spotlight({ near, height }: { near: boolean; height: number }) {
  const gl = useThree((s) => s.gl)
  const target = useMemo(() => new THREE.Object3D(), [])
  const light = useRef<THREE.SpotLight>(null)
  const dust = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#F4F0FF') },
          uOpacity: { value: 0.85 },
          uTime: { value: 0 },
          uHeight: { value: height },
          uViewH: { value: 800 },
        },
        vertexShader: DUST_VERTEX,
        fragmentShader: DUST_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [height],
  )
  const pool = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color('#D9D0FF') }, uOpacity: { value: 0.32 } },
        vertexShader: POOL_VERTEX,
        fragmentShader: POOL_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )
  const dustGeo = useMemo(() => {
    const seeds = new Float32Array(DUST * 3)
    let s = 17
    for (let i = 0; i < seeds.length; i++) seeds[i] = (s = (s * 16807) % 2147483647) / 2147483647
    const g = new THREE.BufferGeometry()
    // positions are worked out in the shader; this only sets the count
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3))
    return g
  }, [])
  useLayoutEffect(() => {
    if (light.current) light.current.target = target
  }, [target])
  useLayoutEffect(
    () => () => {
      ;[dust, pool].forEach((m) => m.dispose())
      dustGeo.dispose()
    },
    [dust, pool, dustGeo],
  )

  const size = useMemo(() => new THREE.Vector2(), [])
  useFrame((state) => {
    if (!near) return
    const t = state.clock.elapsedTime
    dust.uniforms.uTime.value = t
    const cam = state.camera as THREE.PerspectiveCamera
    dust.uniforms.uViewH.value = gl.getDrawingBufferSize(size).y / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))
  })

  return (
    <group position={[PLATTER[0], 0, PLATTER[2]]}>
      <primitive object={target} position={[0, FLOOR, 0]} />
      <spotLight
        ref={light}
        position={[0, FLOOR + height, 0]}
        angle={Math.atan((R_BOTTOM * 1.25) / height)}
        penumbra={0.75}
        decay={0}
        intensity={2.6}
        color="#F3EFFF"
        castShadow={near}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={8}
        shadow-blurSamples={16}
        shadow-bias={-0.0005}
        shadow-camera-near={1}
        shadow-camera-far={height + 2}
      />
      <LightCone height={height} rTop={R_TOP} rBottom={R_BOTTOM} color="#E8E2FF" opacity={0.26} additive near={near} position={[0, FLOOR, 0]} />
      <points geometry={dustGeo} material={dust} frustumCulled={false} renderOrder={3} />
      <mesh material={pool} position={[0, FLOOR + 0.004, 0]} rotation-x={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[R_BOTTOM * 2.6, R_BOTTOM * 2.6]} />
      </mesh>
      <mesh position={[0, FLOOR + 0.008, 0]} rotation-x={-Math.PI / 2} receiveShadow renderOrder={1}>
        <planeGeometry args={[12, 12]} />
        <shadowMaterial transparent opacity={0.6} />
      </mesh>
    </group>
  )
}

const center = new THREE.Vector3()

/**
 * The listening party: a cream turntable alone under a spotlight in a dark
 * room, playing the party record. Grab the record and spin it.
 */
export default function Turntable({ index, near }: StationProps) {
  const side = useSide(0.42)
  const { camera, size, scene } = useThree()

  const root = useRef<THREE.Group>(null)
  const deck = useRef<THREE.Group>(null)
  const record = useRef<THREE.Group>(null)
  const arm = useRef<THREE.Group>(null)
  const spin = useRef(RPM33)
  const held = useRef<{ angle: number; tm: number; speed: number } | null>(null)

  // everything on the deck casts a shadow under the spotlight
  useLayoutEffect(() => {
    deck.current?.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) mesh.castShadow = true
    })
  }, [])

  // the room's ambient light dims as you arrive, so the spotlight does the work
  useLayoutEffect(
    () => () => {
      scene.environmentIntensity = 1
    },
    [scene],
  )

  // the angle of the pointer around the record's centre, on screen
  const screenAngle = (clientX: number, clientY: number) => {
    record.current?.getWorldPosition(center)
    center.project(camera)
    const cx = ((center.x + 1) / 2) * size.width
    const cy = ((1 - center.y) / 2) * size.height
    return Math.atan2(-(clientY - cy), clientX - cx)
  }

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (fromUi(e)) return
    e.stopPropagation()
    ;(e.target as unknown as Element).setPointerCapture?.(e.pointerId)
    const { clientX, clientY } = e.nativeEvent
    held.current = { angle: screenAngle(clientX, clientY), tm: performance.now(), speed: 0 }
    setGrabbing(true)
  }

  const onUp = (e: ThreeEvent<PointerEvent>) => {
    if (!held.current) return
    ;(e.target as unknown as Element).releasePointerCapture?.(e.pointerId)
    held.current = null
    setGrabbing(false)
  }

  // the record follows the hand around its centre (pointer capture keeps this coming off the record too)
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const h = held.current
    const r = record.current
    if (!h || !r) return
    const { clientX, clientY } = e.nativeEvent
    const a = screenAngle(clientX, clientY)
    let d = a - h.angle
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    h.angle = a
    r.rotation.y += d
    const now = performance.now()
    const speed = d / Math.max(0.008, (now - h.tm) / 1000)
    h.tm = now
    h.speed += (speed - h.speed) * 0.5
    spin.current = -h.speed
  }

  useFrame((state, rawDt) => {
    if (!near) {
      return
    }
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime
    const here = 1 - THREE.MathUtils.smoothstep(Math.abs(live.t - index), 0.15, 0.75)
    scene.environmentIntensity = 1 - here * 0.7

    const r = record.current
    if (r && !held.current) {
      // back up to 33⅓ once it's let go
      spin.current += (RPM33 - spin.current) * Math.min(1, dt * 1.2)
      r.rotation.y -= spin.current * dt
    }
    if (arm.current) {
      const want = ARM_START - 0.04 * Math.sin(t * 0.05)
      arm.current.rotation.y += (want - arm.current.rotation.y) * Math.min(1, dt * 3)
    }
    if (root.current) {
      // the whole set turns a touch toward the mouse
      root.current.rotation.y += (-0.42 * side.dir + state.pointer.x * 0.1 - root.current.rotation.y) * Math.min(1, dt * 2)
      root.current.rotation.x += (0.5 - state.pointer.y * 0.05 - root.current.rotation.x) * Math.min(1, dt * 2)
    }
  })

  return (
    <group position={[side.x, side.y - 0.25, 0]} scale={side.s * (side.portrait ? 0.92 : 0.84)}>
      {/* a faint violet rim from behind, so the deck's edges read against the dark */}
      <pointLight position={[-3.5 * side.dir, 2.5, -4]} color={VIOLET} intensity={14} distance={12} decay={2} />
      <group ref={root} rotation={[0.5, -0.42 * side.dir, 0]}>
        <Spotlight near={near} height={side.portrait ? 4.6 : 7.5} />
        <group ref={deck}>
          <Deck
            light
            title="Listening Party"
            sub="Side A · 33⅓"
            labelColor={VIOLET}
            labelInk="#F4F3F0"
            record={record}
            arm={arm}
            on
            recordHandlers={{
              onPointerDown: onDown,
              onPointerUp: onUp,
              onPointerMove: onMove,
              onPointerOver: () => (document.body.style.cursor = 'grab'),
              onPointerOut: () => !held.current && (document.body.style.cursor = ''),
            }}
          />
        </group>
      </group>
    </group>
  )
}
