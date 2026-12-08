import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useJam } from '../../store/jam'
import { toy } from '../materials'
import { useCanvasTexture } from '../useCanvasTexture'
import { C } from './palette'

/** Shared vinyl-face texture: grooves + a printed centre label. */
export function useVinylTexture(labelColor: string = C.tomato, text = 'PRODUCEATHON', sub = 'SIDE A · 33⅓') {
  return useCanvasTexture(
    1024,
    1024,
    (ctx, w) => {
      const c = w / 2
      ctx.fillStyle = '#16121f'
      ctx.beginPath()
      ctx.arc(c, c, c, 0, Math.PI * 2)
      ctx.fill()
      // grooves
      for (let r = 175; r < c - 12; r += 3.2) {
        ctx.strokeStyle = `rgba(255,255,255,${0.02 + (Math.sin(r * 0.21) + 1) * 0.022})`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(c, c, r, 0, Math.PI * 2)
        ctx.stroke()
      }
      // track gaps
      ;[260, 340, 410].forEach((r) => {
        ctx.strokeStyle = 'rgba(0,0,0,0.7)'
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.arc(c, c, r, 0, Math.PI * 2)
        ctx.stroke()
      })
      // sheen
      const g = ctx.createConicGradient(0, c, c)
      g.addColorStop(0, 'rgba(255,255,255,0.10)')
      g.addColorStop(0.12, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, 'rgba(255,255,255,0.10)')
      g.addColorStop(0.62, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(255,255,255,0.10)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(c, c, c - 4, 0, Math.PI * 2)
      ctx.fill()
      // label
      ctx.fillStyle = labelColor
      ctx.beginPath()
      ctx.arc(c, c, 168, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = C.cream
      ctx.textAlign = 'center'
      ctx.font = '800 44px "Bricolage Grotesque Variable", sans-serif'
      ctx.fillText(text, c, c - 50)
      ctx.font = '600 22px "JetBrains Mono Variable", monospace'
      ctx.fillText(sub, c, c + 78)
      ctx.fillStyle = '#16121f'
      ctx.beginPath()
      ctx.arc(c, c, 14, 0, Math.PI * 2)
      ctx.fill()
    },
    [labelColor, text, sub],
  )
}

export function Record({ spin = true, labelColor }: { spin?: boolean; labelColor?: string }) {
  const disc = useRef<THREE.Group>(null)
  const speed = useRef(0.3)
  const tex = useVinylTexture(labelColor)

  useFrame((_, dt) => {
    if (!spin || !disc.current) return
    const target = useJam.getState().playing ? 3.5 : 0.35
    speed.current += (target - speed.current) * Math.min(1, dt * 2)
    disc.current.rotation.z -= speed.current * dt
  })

  return (
    <group ref={disc}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1, 1, 0.035, 64, 1, true]} />
        <meshStandardMaterial color="#16121f" roughness={0.3} />
      </mesh>
      {/* faces are circles so the printed label stays upright */}
      {[1, -1].map((side) => (
        <mesh key={side} position={[0, 0, side * 0.0175]} rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
          <circleGeometry args={[1, 64]} />
          <meshPhysicalMaterial map={tex} roughness={0.32} clearcoat={1} clearcoatRoughness={0.2} />
        </mesh>
      ))}
    </group>
  )
}

/** A record sliding out of its sleeve. Clicking it drops the needle (see Hero). */
export default function Vinyl() {
  const sleeve = useCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = C.butter
    ctx.fillRect(0, 0, w, h)
    const cols = [C.tomato, C.bubble, C.sky, C.mint, C.grape]
    cols.forEach((c, i) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(w * 0.5, h * 1.05, h * (0.95 - i * 0.16), Math.PI, 0)
      ctx.fill()
    })
    ctx.fillStyle = C.inkDeep
    ctx.font = '800 120px "Bricolage Grotesque Variable", sans-serif'
    ctx.fillText('VOL.1', 70, 170)
    ctx.font = '600 40px "JetBrains Mono Variable", monospace'
    ctx.fillText('PRODUCEATHON', 76, 240)
  })

  return (
    <group>
      <group position={[0.55, 0.05, -0.02]}>
        <Record />
      </group>
      <RoundedBox args={[2.1, 2.1, 0.05]} radius={0.02} position={[-0.35, 0, -0.08]} material={toy(C.butter)} />
      <mesh position={[-0.35, 0, -0.05]}>
        <planeGeometry args={[2.06, 2.06]} />
        <meshStandardMaterial map={sleeve} roughness={0.6} />
      </mesh>
    </group>
  )
}
