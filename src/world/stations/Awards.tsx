import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useCanvasTexture } from '../../three/useCanvasTexture'
import { satin } from '../../three/materials'
import { EVENT } from '../../data/event'
import LightCone from '../parts/LightCone'
import { fromUi, setPointing, useSide } from '../frame'
import type { StationProps } from '../World'

const FLOOR = -1.45

type Prize = {
  title: string
  tag: string
  metal: string
  label: string
  ink: string
  /** the plinth: x, height, how far forward */
  x: number
  h: number
  z: number
  w: number
  r: number
}

const PRIZES: Prize[] = [
  { title: 'Best Guitar Riff', tag: 'Craft prizes', metal: '#D9DCE1', label: '#141414', ink: '#F4F3F0', x: -1.42, h: 0.95, z: 0.25, w: 1.18, r: 0.48 },
  { title: 'Song of the Weekend', tag: 'Grand prize', metal: '#E6C47A', label: '#6A4CFF', ink: '#F4F3F0', x: 0, h: 1.5, z: 0, w: 1.32, r: 0.6 },
  { title: 'Indie & Folk', tag: 'Genre prizes', metal: '#9C86FF', label: '#F3F1EC', ink: '#141414', x: 1.42, h: 0.66, z: 0.25, w: 1.18, r: 0.48 },
]

/** The face of an award record: metal grooves around a printed label. */
function useDiscFace(p: Prize) {
  return useCanvasTexture(
    1024,
    1024,
    (ctx, w) => {
      const c = w / 2
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(c, c, c, 0, Math.PI * 2)
      ctx.fill()
      for (let r = c * 0.36; r < c * 0.98; r += 3) {
        ctx.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.06})`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(c, c, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = p.label
      ctx.beginPath()
      ctx.arc(c, c, c * 0.33, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = p.ink
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '600 34px "Geist Variable", sans-serif'
      const words = p.title.toUpperCase().split(' ')
      const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [words.join(' ')]
      lines.forEach((l, i) => ctx.fillText(l, c, c - 60 + i * 40 - (lines.length - 1) * 10))
      ctx.font = '500 22px "Geist Mono Variable", monospace'
      ctx.globalAlpha = 0.7
      ctx.fillText(`PRODUCEATHON · ${EVENT.edition}`, c, c + 70)
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(c, c, 10, 0, Math.PI * 2)
      ctx.fillStyle = '#111'
      ctx.fill()
    },
    [p.title, p.label, p.ink],
  )
}

/** The small engraved line on the front of each plinth. */
function useTag(tag: string) {
  return useCanvasTexture(
    512,
    96,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '500 34px "Geist Mono Variable", monospace'
      ctx.fillStyle = 'rgba(20,20,20,0.62)'
      const text = tag.toUpperCase().split('').join(String.fromCharCode(8202))
      ctx.fillText(text, w / 2 + 14, h / 2)
      const tw = ctx.measureText(text).width
      ctx.fillStyle = '#6A4CFF'
      ctx.beginPath()
      ctx.arc(w / 2 - tw / 2 - 8, h / 2, 7, 0, Math.PI * 2)
      ctx.fill()
    },
    [tag],
  )
}

function Winner({ p, i, near }: { p: Prize; i: number; near: boolean }) {
  const face = useDiscFace(p)
  const tag = useTag(p.tag)
  const disc = useRef<THREE.Group>(null)
  const hover = useRef(false)
  const spin = useRef(0)
  const lift = useRef(0)

  const mats = useMemo(() => {
    const cap = new THREE.MeshPhysicalMaterial({ color: p.metal, map: face, metalness: 0.5, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.4 })
    const rim = new THREE.MeshStandardMaterial({ color: p.metal, metalness: 0.8, roughness: 0.3 })
    return [rim, cap, cap]
  }, [p.metal, face])
  useLayoutEffect(() => () => mats.forEach((m) => m.dispose()), [mats])

  const top = FLOOR + p.h
  useFrame((state, rawDt) => {
    const d = disc.current
    if (!near || !d) return
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime
    lift.current += ((hover.current ? 1 : 0) - lift.current) * (1 - Math.exp(-dt * 6))
    spin.current *= Math.exp(-dt * 1.1)
    d.position.y = top + p.r + 0.16 + Math.sin(t * 0.9 + i * 1.7) * 0.05 + lift.current * 0.18
    d.rotation.y += (0.32 + spin.current) * dt * (i === 1 ? 1 : -1)
    d.scale.setScalar(1 + lift.current * 0.06)
  })

  return (
    <group position={[p.x, 0, p.z]}>
      {/* the plinth: paper-white, soft-edged */}
      <RoundedBox args={[p.w, p.h, p.w]} radius={0.06} smoothness={4} position={[0, FLOOR + p.h / 2, 0]} castShadow receiveShadow material={satin('#EFEDE8', { roughness: 0.72 })} />
      <mesh position={[0, FLOOR + p.h - Math.min(0.32, p.h * 0.3), p.w / 2 + 0.002]}>
        <planeGeometry args={[p.w * 0.9, p.w * 0.9 * (96 / 512)]} />
        <meshBasicMaterial map={tag} transparent toneMapped={false} />
      </mesh>

      {/* its record, floating and turning above it */}
      <group
        ref={disc}
        position={[0, top + p.r + 0.16, 0]}
        onPointerOver={(e) => {
          if (fromUi(e)) return
          e.stopPropagation()
          hover.current = true
          setPointing(true)
        }}
        onPointerOut={() => {
          hover.current = false
          setPointing(false)
        }}
        onClick={(e) => {
          if (fromUi(e)) return
          e.stopPropagation()
          spin.current = 12
        }}
      >
        <mesh rotation-x={Math.PI / 2} material={mats} castShadow>
          <cylinderGeometry args={[p.r, p.r, 0.045, 96]} />
        </mesh>
      </group>

      {/* a soft beam of light from above onto each one */}
      <LightCone height={5.2} rTop={0.1} rBottom={p.r * 1.45} color="#9F8CFF" opacity={0.11} near={near} position={[0, top, 0]} />
    </group>
  )
}

/**
 * Prizes: three paper-white plinths, a grand prize in the middle, with an
 * award record floating and turning above each one under its own soft beam
 * of light. Real soft shadows fall on the plinths and the floor. Hover a
 * record to lift it; click to spin it.
 */
export default function Awards({ near }: StationProps) {
  const side = useSide(0.48)
  const root = useRef<THREE.Group>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const key = useRef<THREE.SpotLight>(null)
  useLayoutEffect(() => {
    if (key.current) key.current.target = target
  }, [target])

  useFrame((state, rawDt) => {
    const r = root.current
    if (!near || !r) return
    const k = Math.min(1, Math.min(rawDt, 1 / 30) * 2)
    r.rotation.y += (-0.3 * side.dir + state.pointer.x * 0.12 - r.rotation.y) * k
    r.rotation.x += (0.16 - state.pointer.y * 0.05 - r.rotation.x) * k
  })

  return (
    <group position={[side.x, side.y - 0.1, 0]} scale={side.s * (side.portrait ? 1.05 : 1.12)}>
      <group ref={root} rotation={[0.16, -0.3 * side.dir, 0]}>
        <primitive object={target} position={[0, FLOOR + 1, 0]} />
        <spotLight
          ref={key}
          position={[-3.2, 6.5, 4.5]}
          angle={0.55}
          penumbra={1}
          decay={0}
          intensity={1.1}
          color="#FFF8EE"
          castShadow={near}
          shadow-mapSize={[1024, 1024]}
          shadow-radius={9}
          shadow-blurSamples={16}
          shadow-bias={-0.0006}
          shadow-camera-near={3}
          shadow-camera-far={18}
        />
        {PRIZES.map((p, i) => (
          <Winner key={p.title} p={p} i={i} near={near} />
        ))}
        {/* the floor only shows the shadows falling on it */}
        <mesh position={[0, FLOOR, 0]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[16, 16]} />
          <shadowMaterial transparent opacity={0.13} />
        </mesh>
      </group>
    </group>
  )
}
