import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { onTrigger } from '../audio/bus'
import { CAM_DIST, FOV, frameSize } from './frame'
import { buildShapeData, FIELD_N, FIELD_ROWS, FIELD_W, SHAPE_ORDER, SHAPES } from './shapes'
import { live } from './store'
import type { Found } from './World'

const NOISE = /* glsl */ `
  // 3D simplex noise, Ashima Arts / Stefan Gustavson (MIT)
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
`

const VERTEX = /* glsl */ `
  uniform sampler2D uShapes;
  uniform float uTime;
  uniform float uMix;
  uniform float uScale;
  uniform float uBeat;
  uniform float uSize;
  uniform float uViewH;
  uniform float uAlpha;
  uniform float uDark;
  uniform vec3 uPointer;
  // the two shapes being blended: index, where, tilt, spin, how much to keep clear of the text
  uniform int uFrom;
  uniform int uTo;
  uniform vec3 uCenterA;
  uniform vec3 uCenterB;
  uniform vec2 uTurnA;
  uniform vec2 uTurnB;
  uniform float uLeftA;
  uniform float uLeftB;
  uniform float uDirA;
  uniform float uDirB;
  uniform vec2 uBandA;
  uniform vec2 uBandB;
  uniform float uShapeAlphaA;
  uniform float uShapeAlphaB;

  varying float vAlpha;
  varying float vTone;

  ${NOISE}

  vec3 shapePoint(int shape, vec3 center, vec2 turn) {
    int id = gl_VertexID;
    vec4 s = texelFetch(uShapes, ivec2(id % ${FIELD_W}, shape * ${FIELD_ROWS} + id / ${FIELD_W}), 0);
    vec3 p = s.xyz;
    // the point's own motion (see shapes.ts)
    float mode = floor(s.w);
    float amp = fract(s.w);
    if (mode == 1.0) p.y += amp * (sin(p.x * 0.55 + uTime * 1.3) + sin(p.z * 0.8 - uTime * 0.9) * 0.6) * 0.55;
    else if (mode == 2.0) p.y += amp * sin(length(p.xz) * 1.6 - uTime * 2.4) * 0.22;
    else if (mode == 3.0) p *= 1.0 + amp * sin(uTime * 1.7 + p.y) * 0.06;
    p *= uScale;
    // spin about the shape's own up axis, then tilt it toward the camera
    float a = uTime * turn.y;
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
    float t = turn.x;
    p.yz = mat2(cos(t), -sin(t), sin(t), cos(t)) * p.yz;
    // falling points drop straight down the screen, whichever way the shape is turned
    if (mode == 4.0) {
      float span = 9.0 * uScale;
      p.y = mod(p.y - uTime * (0.2 + amp * 0.5) * uScale + span * 0.5, span) - span * 0.5;
      p.x += sin(uTime * 1.3 + p.z * 3.0 + p.y) * 0.12;
    }
    return p + center;
  }

  void main() {
    // position holds three random numbers per point
    float seed = position.x;
    // points leave one shape and arrive in the next at slightly different moments
    float m = clamp((uMix - seed * 0.35) / 0.65, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 a = shapePoint(uFrom, uCenterA, uTurnA);
    vec3 b = shapePoint(uTo, uCenterB, uTurnB);
    vec3 center = mix(uCenterA, uCenterB, m);

    // in between shapes the points flow from one to the other along a soft arc
    // that swings up and toward the camera, loosened by a gentle current
    float chaos = sin(3.14159 * m);
    vec3 q = mix(a, b, m) * 0.16 + vec3(0.0, 0.0, uTime * 0.07);
    vec3 n = vec3(snoise(q), snoise(q + vec3(19.1, 3.7, 0.0)), snoise(q + vec3(7.7, 0.0, 11.3)));
    vec3 arc = mix(a, b, 0.5) + vec3(0.0, 1.0, 3.2) * (0.5 + position.z) + n * 1.4;
    float im = 1.0 - m;
    vec3 p = im * im * a + 2.0 * im * m * arc + m * m * b;
    p += n * (0.1 + chaos * 0.6);

    // the beat pushes everything out a touch
    p += normalize(p - center + 1e-4) * uBeat * (0.1 + position.z * 0.3);

    // the mouse parts the points around it
    vec2 under = uPointer.xy * -p.z;
    vec2 away = p.xy - under;
    float d = length(away);
    p.xy += away / max(d, 1e-3) * smoothstep(2.4, 0.0, d) * uPointer.z * 1.2;

    vec4 clip = projectionMatrix * vec4(p, 1.0);
    gl_Position = clip;
    float depth = max(0.5, -p.z);
    // never bigger than a few pixels, so nothing turns into a blurry blob up close
    gl_PointSize = min(uSize * (0.45 + position.y * 0.9) * (1.0 + chaos * 0.25 + uBeat * 0.3) * uViewH / depth, uViewH * 0.0042);

    // quieter over the text: on the left, or on the right when a section is flipped
    float ndcX = clip.x / clip.w;
    float calmA = mix(uLeftA, 1.0, smoothstep(-0.55, 0.2, ndcX * uDirA));
    float calmB = mix(uLeftB, 1.0, smoothstep(-0.55, 0.2, ndcX * uDirB));
    float calm = mix(calmA, calmB, m);
    // on phones, only inside the section's art slot (bottom, top in ndc y)
    float ndcY = clip.y / clip.w;
    vec2 band = mix(uBandA, uBandB, m);
    calm *= smoothstep(band.x - 0.04, band.x + 0.1, ndcY) * (1.0 - smoothstep(band.y - 0.1, band.y + 0.03, ndcY));
    // fade out right in front of the lens and far away
    float near = smoothstep(2.5, 7.0, depth);
    float far = 1.0 - smoothstep(26.0, 40.0, depth);
    // a lighter mist while it's between shapes
    vAlpha = uAlpha * mix(uShapeAlphaA, uShapeAlphaB, m) * calm * near * far * (0.45 + 0.55 * position.z) * (1.0 - chaos * 0.35);
    vTone = position.y;
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uColA;
  uniform vec3 uColB;
  varying float vAlpha;
  varying float vTone;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.1, d) * vAlpha;
    gl_FragColor = vec4(mix(uColA, uColB, vTone), a);
    #include <colorspace_fragment>
  }
`

const ndc = new THREE.Vector2()
const buffer = new THREE.Vector2()

/**
 * The particle field: one cloud of points that forms a different shape for
 * every section (a galaxy, an ocean, a clock, a record, a trophy, a city, a
 * helix, a bubble). Between sections it comes apart, swirls and streams
 * past the camera, then settles into the next shape. It sits in camera
 * space, so it's always in view while the world flies by behind it.
 */
export default function Field({ found, dark, reduced }: { found: Found[]; dark: number[]; reduced: boolean }) {
  const texture = useMemo(() => {
    const tex = new THREE.DataTexture(buildShapeData(), FIELD_W, FIELD_ROWS * SHAPE_ORDER.length, THREE.RGBAFormat, THREE.FloatType)
    tex.needsUpdate = true
    return tex
  }, [])

  const geometry = useMemo(() => {
    const seeds = new Float32Array(FIELD_N * 3)
    let s = 99
    for (let i = 0; i < seeds.length; i++) seeds[i] = (s = (s * 16807) % 2147483647) / 2147483647
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(seeds, 3))
    return g
  }, [])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uShapes: { value: texture },
          uTime: { value: 0 },
          uMix: { value: 0 },
          uScale: { value: 1 },
          uBeat: { value: 0 },
          uSize: { value: 0.045 },
          uViewH: { value: 800 },
          uAlpha: { value: 0.6 },
          uDark: { value: 0 },
          uPointer: { value: new THREE.Vector3() },
          uFrom: { value: 0 },
          uTo: { value: 0 },
          uCenterA: { value: new THREE.Vector3(0, 0, -16) },
          uCenterB: { value: new THREE.Vector3(0, 0, -16) },
          uTurnA: { value: new THREE.Vector2() },
          uTurnB: { value: new THREE.Vector2() },
          uLeftA: { value: 0.3 },
          uLeftB: { value: 0.3 },
          uDirA: { value: 1 },
          uDirB: { value: 1 },
          uBandA: { value: new THREE.Vector2(-9, 9) },
          uBandB: { value: new THREE.Vector2(-9, 9) },
          uShapeAlphaA: { value: 1 },
          uShapeAlphaB: { value: 1 },
          uColA: { value: new THREE.Color('#6A4CFF') },
          uColB: { value: new THREE.Color('#A996FF') },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    [texture],
  )
  useEffect(
    () => () => {
      texture.dispose()
      geometry.dispose()
      material.dispose()
    },
    [texture, geometry, material],
  )

  // the beat
  const beat = useRef(0)
  useEffect(
    () =>
      onTrigger((id, v) => {
        if (id === 'kick' || id === 'bass') beat.current = Math.max(beat.current, 0.6 + v * 0.4)
      }),
    [],
  )

  const shapeOf = useMemo(() => found.map((f) => Math.max(0, SHAPE_ORDER.indexOf(f.name))), [found])
  const slots = useMemo(() => found.map((f) => f.el.querySelector<HTMLElement>('.stage__art')), [found])
  const pointer = useRef(new THREE.Vector3())
  const colA = useMemo(() => [new THREE.Color('#6A4CFF'), new THREE.Color('#8E76FF')], [])
  const colB = useMemo(() => [new THREE.Color('#B3A3FF'), new THREE.Color('#E2DBFF')], [])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const u = material.uniforms
    const n = found.length
    const t = n ? Math.min(n - 1, Math.max(0, live.t)) : 0
    const i0 = Math.floor(t)
    const i1 = Math.min(n - 1, i0 + 1)
    const mix = n > 1 ? t - i0 : 0

    if (!reduced) u.uTime.value += dt
    u.uMix.value = mix

    const { width, height } = state.size
    const f = frameSize(width, height)
    const cam = state.camera as THREE.PerspectiveCamera
    u.uViewH.value = state.gl.getDrawingBufferSize(buffer).y / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))
    u.uScale.value = f.portrait ? 0.62 : Math.min(1.1, f.hw / 5.8)
    u.uAlpha.value = f.portrait ? 0.45 : 0.62

    const tanH = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const place = (
      i: number,
      c: THREE.Vector3,
      turn: THREE.Vector2,
      band: THREE.Vector2,
      alpha: { value: number },
      dir: { value: number },
    ) => {
      const def = SHAPES[SHAPE_ORDER[shapeOf[i] ?? 0]]
      const hw = tanH * f.aspect * def.depth
      const side = found[i]?.side ?? 1
      dir.value = f.portrait ? 1 : side
      const x = f.portrait ? 0 : (def.place === 'side' ? hw * (def.right ?? 0.44) : def.place === 'wide' ? hw * 0.12 : 0) * side
      alpha.value = f.portrait && def.phone === false ? 0 : (def.alpha ?? 1)
      c.set(x, def.y * (def.depth / CAM_DIST) * 0.6, -def.depth)
      turn.set(def.tilt, def.spin)
      band.set(-9, 9)
      // phones: the shape rides along with the section's art slot and stays inside it
      const slot = f.portrait ? slots[i] : null
      if (slot) {
        const r = slot.getBoundingClientRect()
        const top = 1 - (2 * r.top) / height
        const bottom = 1 - (2 * r.bottom) / height
        c.y = ((top + bottom) / 2) * tanH * def.depth
        band.set(bottom, top)
      }
      return f.portrait ? 1 : def.place === 'side' ? 0.18 : def.place === 'wide' ? 0.3 : 1
    }
    if (n) {
      u.uFrom.value = shapeOf[i0]
      u.uTo.value = shapeOf[i1]
      u.uLeftA.value = place(i0, u.uCenterA.value, u.uTurnA.value, u.uBandA.value, u.uShapeAlphaA, u.uDirA)
      u.uLeftB.value = place(i1, u.uCenterB.value, u.uTurnB.value, u.uBandB.value, u.uShapeAlphaB, u.uDirB)
      // brighter points over the dark listening room
      const night = THREE.MathUtils.lerp(dark[i0] ?? 0, dark[i1] ?? 0, mix)
      u.uColA.value.copy(colA[0]).lerp(colA[1], night)
      u.uColB.value.copy(colB[0]).lerp(colB[1], night)
      u.uAlpha.value *= 1 + night * 0.4
    }

    beat.current = Math.max(0, beat.current - dt * 3.2)
    u.uBeat.value = reduced ? 0 : beat.current

    // the mouse, as a direction from the camera (the shader finds it at each point's depth)
    ndc.copy(state.pointer)
    const k = 1 - Math.exp(-dt * 8)
    pointer.current.x += (ndc.x * tanH * f.aspect - pointer.current.x) * k
    pointer.current.y += (ndc.y * tanH - pointer.current.y) * k
    pointer.current.z += ((reduced ? 0 : 1) - pointer.current.z) * k
    u.uPointer.value.copy(pointer.current)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={-10} />
}
