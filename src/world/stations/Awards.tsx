import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useCanvasTexture } from '../../three/useCanvasTexture'
import { audio } from '../../audio'
import { EVENT } from '../../data/event'
import { fromUi, setPointing, useSide } from '../frame'
import type { StationProps } from '../World'

type Plaque = { title: string; sub: string; metal: string; label: string; ink: string; sound: string; x: number; z: number; rot: number; s: number }

const PLAQUES: Plaque[] = [
  { title: 'Best Guitar Riff', sub: 'Craft prize', metal: '#D9DCE1', label: '#141414', ink: '#F4F3F0', sound: 'pluck', x: -1.45, z: -0.5, rot: 0.38, s: 0.86 },
  { title: 'Song of the Weekend', sub: 'Grand prize', metal: '#D8B46A', label: '#6A4CFF', ink: '#F4F3F0', sound: 'chord', x: 0, z: 0, rot: 0, s: 1 },
  { title: 'Indie & Folk', sub: 'Genre prize', metal: '#8E76FF', label: '#F3F1EC', ink: '#141414', sound: 'lead', x: 1.45, z: -0.5, rot: -0.38, s: 0.86 },
]

/** A metallic record with fine grooves and a printed label, facing +z. */
function Disc({ metal, label, ink, title }: { metal: string; label: string; ink: string; title: string }) {
  const tex = useCanvasTexture(1024, 1024, (ctx, w) => {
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
    ctx.fillStyle = label
    ctx.beginPath()
    ctx.arc(c, c, c * 0.33, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '600 34px "Geist Variable", sans-serif'
    const words = title.toUpperCase().split(' ')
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
  }, [metal, label, ink, title])
  return (
    <mesh>
      <circleGeometry args={[0.62, 96]} />
      <meshPhysicalMaterial color={metal} map={tex} metalness={0.9} roughness={0.22} clearcoat={0.6} />
    </mesh>
  )
}

/** The small engraved plate under each record. */
function Plate({ title, sub }: { title: string; sub: string }) {
  const tex = useCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#E9E4D8'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#141414'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '600 44px "Geist Variable", sans-serif'
    ctx.fillText(title, w / 2, h * 0.4)
    ctx.font = '500 24px "Geist Mono Variable", monospace'
    ctx.globalAlpha = 0.6
    ctx.fillText(sub.toUpperCase(), w / 2, h * 0.78)
  }, [title, sub])
  return (
    <mesh position={[0, -0.86, 0.06]}>
      <planeGeometry args={[0.9, 0.225]} />
      <meshStandardMaterial map={tex} metalness={0.4} roughness={0.35} />
    </mesh>
  )
}

function Frame({ p, i, near }: { p: Plaque; i: number; near: boolean }) {
  const g = useRef<THREE.Group>(null)
  const disc = useRef<THREE.Group>(null)
  const hover = useRef(false)
  const spin = useRef(0)

  useFrame((state, rawDt) => {
    if (!near || !g.current) return
    const dt = Math.min(rawDt, 1 / 30)
    const t = state.clock.elapsedTime
    const k = 1 - Math.exp(-dt * 6)
    const h = hover.current
    g.current.position.y = Math.sin(t * 0.8 + i * 1.3) * 0.07 + (h ? 0.08 : 0)
    g.current.position.z = p.z + (h ? 0.5 : 0)
    g.current.rotation.y += ((h ? 0 : p.rot) + state.pointer.x * 0.08 - g.current.rotation.y) * k
    g.current.rotation.x += (-state.pointer.y * 0.06 - g.current.rotation.x) * k
    const s = p.s * (h ? 1.08 : 1)
    g.current.scale.setScalar(g.current.scale.x + (s - g.current.scale.x) * k)
    spin.current *= Math.exp(-dt * 0.9)
    if (disc.current) disc.current.rotation.z -= (0.15 + spin.current) * dt
  })

  return (
    <group
      ref={g}
      position={[p.x, 0, p.z]}
      rotation={[0, p.rot, 0]}
      scale={p.s}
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
        spin.current = 14
        audio.play(p.sound, 0.8)
      }}
    >
      {/* frame + mat */}
      <RoundedBox args={[1.6, 2.1, 0.1]} radius={0.04} position={[0, -0.12, -0.06]}>
        <meshPhysicalMaterial color="#1A191E" roughness={0.35} clearcoat={0.6} />
      </RoundedBox>
      <mesh position={[0, -0.12, 0]}>
        <planeGeometry args={[1.42, 1.92]} />
        <meshStandardMaterial color="#F6F4EF" roughness={0.9} />
      </mesh>
      <group ref={disc} position={[0, 0.12, 0.03]}>
        <Disc metal={p.metal} label={p.label} ink={p.ink} title={p.title} />
      </group>
      <Plate title={p.title} sub={p.sub} />
      {/* glass */}
      <mesh position={[0, -0.12, 0.08]}>
        <planeGeometry args={[1.42, 1.92]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.08} roughness={0.05} clearcoat={1} depthWrite={false} />
      </mesh>
    </group>
  )
}

/**
 * Prizes: a little wall of framed records. Hover one to take it off the wall,
 * click it to give it a spin.
 */
export default function Awards({ near }: StationProps) {
  const side = useSide(0.44)
  return (
    <group position={[side.x, side.y + 0.1, 0]} scale={side.s * (side.portrait ? 0.95 : 1)}>
      {PLAQUES.map((p, i) => (
        <Frame key={p.title} p={p} i={i} near={near} />
      ))}
      <pointLight position={[0, 1.5, 2.5]} intensity={near ? 6 : 0} distance={8} color="#fff6e8" />
    </group>
  )
}
