import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { useCanvasTexture } from '../../three/useCanvasTexture'
import Guitar from '../../three/instruments/Guitar'
import { ME } from '../../data/team'
import { EVENT } from '../../data/event'
import { audio } from '../../audio'
import { fromUi, setPointing, useSide } from '../frame'
import type { StationProps } from '../World'

const STRUM = ['E3', 'B3', 'E4', 'G#4', 'B4']

/** The instant print: card size, and the photo window on it (about 4:5). */
const CARD: [number, number] = [1.8, 2.5]
const PHOTO: [number, number] = [1.56, 1.97]
const PHOTO_Y = 0.14

function Initials() {
  const tex = useCanvasTexture(
    768,
    970,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, '#6A4CFF')
      g.addColorStop(1, '#C7BAFF')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      for (let r = 80; r < w; r += 60) {
        ctx.beginPath()
        ctx.arc(w * 0.8, h * 0.2, r, 0, Math.PI * 2)
        ctx.lineWidth = 14
        ctx.strokeStyle = 'rgba(255,255,255,0.06)'
        ctx.stroke()
      }
      const initials = ME.name
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
      ctx.fillStyle = '#F4F3F0'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '600 300px "Geist Variable", sans-serif'
      ctx.fillText(initials, w / 2, h / 2 + 16)
    },
    [ME.name],
  )
  return <meshStandardMaterial map={tex} roughness={0.6} />
}

function Photo({ src }: { src: string }) {
  const tex = useTexture(src)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  // a print: lit a little by the room, but never washed out by it
  return <meshStandardMaterial map={tex} roughness={0.55} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.35} />
}

function Caption() {
  const tex = useCanvasTexture(1024, 256, (ctx, _w, h) => {
    ctx.fillStyle = '#141414'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = '500 64px "Geist Variable", sans-serif'
    ctx.fillText(`${ME.name} · ${ME.location}`, 40, h * 0.42)
    ctx.fillStyle = '#6A4CFF'
    ctx.font = '500 34px "Geist Mono Variable", monospace'
    ctx.fillText('FOUNDER', 40, h * 0.8)
  })
  return (
    <mesh position={[0, -CARD[1] / 2 + 0.21, 0.021]}>
      <planeGeometry args={[1.6, 0.4]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  )
}

function Back() {
  const tex = useCanvasTexture(768, 1066, (ctx, w, h) => {
    ctx.fillStyle = '#F7F5F0'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#6A4CFF'
    ctx.font = '500 34px "Geist Mono Variable", monospace'
    ctx.fillText('NOTE TO SELF', 60, 110)
    ctx.fillStyle = '#141414'
    ctx.font = '500 52px "Geist Variable", sans-serif'
    const lines = ['Hacker.', 'Organizer.', 'Built a robot', 'to play guitar.', '', 'Come make', 'something with us.']
    lines.forEach((l, i) => ctx.fillText(l, 60, 230 + i * 78))
    ctx.fillStyle = 'rgba(20,20,20,0.5)'
    ctx.font = '500 30px "Geist Mono Variable", monospace'
    ctx.fillText(`${EVENT.city.toUpperCase()} · ${EVENT.edition}`, 60, h - 80)
  })
  return (
    <mesh position={[0, 0, -0.021]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={CARD} />
      <meshStandardMaterial map={tex} roughness={0.85} />
    </mesh>
  )
}

/**
 * Team: a polaroid of the organiser (click to flip it over) and a guitar you
 * can strum.
 */
export default function Portrait({ near }: StationProps) {
  const side = useSide(0.42)
  const card = useRef<THREE.Group>(null)
  const guitar = useRef<THREE.Group>(null)
  const flipped = useRef(false)
  const wobble = useRef(0)
  const hover = useRef<'card' | 'guitar' | null>(null)

  useFrame((state, rawDt) => {
    if (!near) return
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime
    const k = 1 - Math.exp(-dt * 5)
    const c = card.current
    if (c) {
      const want = (flipped.current ? Math.PI : 0) - 0.12 * side.dir + state.pointer.x * 0.25
      c.rotation.y += (want - c.rotation.y) * k
      c.rotation.x += (-state.pointer.y * 0.18 - c.rotation.x) * k
      c.rotation.z = 0.05 * side.dir + Math.sin(t * 0.6) * 0.02
      c.position.y = Math.sin(t * 0.8) * 0.06
      const s = hover.current === 'card' ? 1.04 : 1
      c.scale.setScalar(c.scale.x + (s - c.scale.x) * k)
    }
    const g = guitar.current
    if (g) {
      wobble.current *= Math.exp(-dt * 3)
      g.rotation.z = -0.5 * side.dir + Math.sin(t * 0.7) * 0.05 + Math.sin(t * 22) * wobble.current * 0.06
      g.rotation.y = -0.5 * side.dir + state.pointer.x * 0.2
      g.position.y = -0.2 + Math.sin(t * 0.9 + 1) * 0.1
    }
  })

  const over = (what: 'card' | 'guitar') => (e: { stopPropagation: () => void } & Parameters<typeof fromUi>[0]) => {
    if (fromUi(e)) return
    e.stopPropagation()
    hover.current = what
    setPointing(true)
  }
  const out = () => {
    hover.current = null
    setPointing(false)
  }

  return (
    <group position={[side.x, side.y + 0.1, 0]} scale={side.s * (side.portrait ? 0.9 : 1)}>
      <group
        ref={card}
        position={[-0.5 * side.dir, 0, 0]}
        onPointerOver={over('card')}
        onPointerOut={out}
        onClick={(e) => {
          if (fromUi(e)) return
          e.stopPropagation()
          flipped.current = !flipped.current
          audio.play('zap', 0.4)
        }}
      >
        <RoundedBox args={[CARD[0], CARD[1], 0.04]} radius={0.015}>
          <meshPhysicalMaterial color="#FBFAF7" roughness={0.7} clearcoat={0.2} />
        </RoundedBox>
        <mesh position={[0, PHOTO_Y, 0.021]}>
          <planeGeometry args={PHOTO} />
          {ME.photo ? <Photo src={ME.photo} /> : <Initials />}
        </mesh>
        <Caption />
        <Back />
      </group>
      <group
        ref={guitar}
        position={[1.35 * side.dir, -0.2, -0.6]}
        scale={0.62}
        onPointerOver={over('guitar')}
        onPointerOut={out}
        onClick={(e) => {
          if (fromUi(e)) return
          e.stopPropagation()
          wobble.current = 1
          audio.play('pluck', 0.5)
          STRUM.forEach((n, i) => window.setTimeout(() => void audio.note(n), i * 45))
        }}
      >
        <Guitar />
      </group>
    </group>
  )
}
