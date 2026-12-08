import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { useJam } from '../../store/jam'
import { matte, toy } from '../materials'
import { useCanvasTexture } from '../useCanvasTexture'
import { C } from './palette'

/** Mixtape. The reels roll whenever the beat is playing. */
export default function Cassette({ color = C.mint, title = 'PRODUCEATHON MIX' }: { color?: string; title?: string }) {
  const reels = useRef<(THREE.Group | null)[]>([])
  const speed = useRef(0)

  const label = useCanvasTexture(
    1024,
    420,
    (ctx, w, h) => {
      ctx.fillStyle = C.cream
      ctx.fillRect(0, 0, w, h)
      const stripes = [C.tomato, C.butter, C.bubble]
      stripes.forEach((c, i) => {
        ctx.fillStyle = c
        ctx.fillRect(0, 300 + i * 36, w, 36)
      })
      ctx.fillStyle = C.inkDeep
      ctx.font = '800 92px "Bricolage Grotesque Variable", sans-serif'
      ctx.textBaseline = 'top'
      ctx.fillText(title, 44, 34)
      ctx.font = '600 38px "JetBrains Mono Variable", monospace'
      ctx.fillText('SIDE A  ·  24:00:00  ·  VOL.1', 48, 150)
      ctx.strokeStyle = C.inkDeep
      ctx.lineWidth = 3
      ;[230, 270].forEach((y) => {
        ctx.beginPath()
        ctx.moveTo(48, y)
        ctx.lineTo(w - 48, y)
        ctx.stroke()
      })
    },
    [title],
  )

  useFrame((_, dt) => {
    const target = useJam.getState().playing ? 6 : 0.6
    speed.current += (target - speed.current) * Math.min(1, dt * 3)
    reels.current.forEach((r) => {
      if (r) r.rotation.z -= speed.current * dt
    })
  })

  return (
    <group>
      <RoundedBox args={[2.2, 1.4, 0.24]} radius={0.08} smoothness={4} material={toy(color)} />
      <mesh position={[0, 0.12, 0.125]}>
        <planeGeometry args={[1.9, 0.78]} />
        <meshStandardMaterial map={label} roughness={0.7} />
      </mesh>
      {/* window */}
      <RoundedBox args={[1.05, 0.34, 0.02]} radius={0.06} position={[0, 0.02, 0.135]} material={matte(C.inkDeep, 0.3)} />
      {[-0.36, 0.36].map((x, i) => (
        <group
          key={x}
          position={[x, 0.02, 0.15]}
          ref={(g) => {
            reels.current[i] = g
          }}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} material={toy(C.white)}>
            <cylinderGeometry args={[0.13, 0.13, 0.03, 24]} />
          </mesh>
          {Array.from({ length: 6 }, (_, k) => (
            <mesh key={k} rotation={[0, 0, (k / 6) * Math.PI * 2]} position={[0, 0, 0.02]} material={matte(C.inkDeep)}>
              <boxGeometry args={[0.03, 0.17, 0.02]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* bottom trapezoid */}
      <RoundedBox args={[1.35, 0.3, 0.06]} radius={0.03} position={[0, -0.52, 0.12]} material={toy(color, { roughness: 0.5 })} />
      {[
        [-0.98, 0.58],
        [0.98, 0.58],
        [-0.98, -0.58],
        [0.98, -0.58],
      ].map(([x, y]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.125]} rotation={[Math.PI / 2, 0, 0]} material={matte('#b9b4c9', 0.3)}>
          <cylinderGeometry args={[0.04, 0.04, 0.02, 10]} />
        </mesh>
      ))}
    </group>
  )
}
