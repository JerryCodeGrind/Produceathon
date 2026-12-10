import { useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`

// a cone of light seen through haze: soft at its edges, streaked with slowly
// drifting shafts, fading out toward the lamp and into the floor
const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float edge = pow(facing, 1.8);
    float h = vUv.y;
    float along = smoothstep(0.0, 0.22, h) * (1.0 - smoothstep(0.62, 1.0, h));
    float a = vUv.x * 6.28318;
    float s1 = 0.5 + 0.5 * sin(a * 11.0 + uTime * 0.35);
    float s2 = 0.5 + 0.5 * sin(a * 23.0 - uTime * 0.22 + 1.7);
    float s3 = 0.5 + 0.5 * sin(a * 5.0 + uTime * 0.12 + 0.6);
    float shafts = 0.35 + 0.65 * s1 * s2 + 0.25 * s3;
    gl_FragColor = vec4(uColor, uOpacity * edge * along * shafts);
    #include <colorspace_fragment>
  }
`

type Props = {
  /** from the floor (y = 0 here) up to the lamp */
  height: number
  rTop: number
  rBottom: number
  color: string
  opacity: number
  /** additive glows on dark backdrops; normal blending reads on light ones */
  additive?: boolean
  near: boolean
  position?: [number, number, number]
}

/**
 * A soft cone of light, like a spotlight beam in a hazy room. Its base sits
 * at the group's origin and it points straight up to the lamp.
 */
export default function LightCone({ height, rTop, rBottom, color, opacity, additive, near, position }: Props) {
  const geometry = useMemo(() => new THREE.CylinderGeometry(rTop, rBottom, height, 72, 1, true).translate(0, height / 2, 0), [height, rTop, rBottom])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: Math.random() * 50 } },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    [color, opacity, additive],
  )
  useLayoutEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  useFrame((_, dt) => {
    if (near) material.uniforms.uTime.value += Math.min(dt, 0.05)
  })
  return <mesh geometry={geometry} material={material} position={position} renderOrder={2} />
}
