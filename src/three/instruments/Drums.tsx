import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { usePulse } from '../usePulse'
import { chrome, matte, toy } from '../materials'
import { useCanvasTexture } from '../useCanvasTexture'
import { C } from './palette'

/** Bass drum facing the camera, with a Produceathon logo on the front head. */
export function KickDrum() {
  const pulse = usePulse(['kick'], 7)
  const head = useRef<THREE.Mesh>(null)
  const shell = useRef<THREE.Group>(null)

  const logo = useCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = C.cream
    ctx.fillRect(0, 0, w, h)
    ctx.translate(w / 2, h / 2)
    ctx.fillStyle = C.tomato
    ctx.beginPath()
    ctx.arc(0, 0, 150, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = C.inkDeep
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(0, 0, 196, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = C.cream
    ctx.font = '800 200px "Bricolage Grotesque Variable", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('P', 4, 10)
    ctx.fillStyle = C.inkDeep
    ctx.font = '700 30px "JetBrains Mono Variable", monospace'
    const label = 'PRODUCEATHON · TORONTO · '
    for (let i = 0; i < label.length; i++) {
      ctx.save()
      ctx.rotate((i / label.length) * Math.PI * 2)
      ctx.fillText(label[i], 0, -225)
      ctx.restore()
    }
  })

  useFrame(() => {
    if (head.current) head.current.position.z = 0.4 + pulse.v * 0.09
    if (shell.current) shell.current.scale.setScalar(1 + pulse.v * 0.035)
  })

  return (
    <group ref={shell}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh material={toy(C.sky)}>
          <cylinderGeometry args={[1, 1, 0.8, 48, 1, true]} />
        </mesh>
        {/* back head */}
        <mesh position={[0, -0.4, 0]} material={matte(C.cream, 0.6)}>
          <cylinderGeometry args={[0.97, 0.97, 0.02, 48]} />
        </mesh>
        {/* hoops */}
        {[0.42, -0.42].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toy(C.cream)}>
            <torusGeometry args={[1, 0.075, 16, 64]} />
          </mesh>
        ))}
        {/* lugs */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2
          return (
            <RoundedBox
              key={i}
              args={[0.1, 0.32, 0.12]}
              radius={0.04}
              position={[Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02]}
              rotation={[0, -a, 0]}
              material={chrome()}
            />
          )
        })}
      </group>
      {/* front head with the logo (a circle so the print stays upright) */}
      <mesh ref={head} position={[0, 0, 0.4]}>
        <circleGeometry args={[0.97, 64]} />
        <meshStandardMaterial map={logo} roughness={0.55} />
      </mesh>
      {/* spurs */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.75, -0.95, 0]} rotation={[0, 0, s * 0.5]} material={chrome()}>
          <cylinderGeometry args={[0.035, 0.035, 0.6, 8]} />
        </mesh>
      ))}
    </group>
  )
}

/** Snare with crossed sticks that whack on snares + claps. */
export function Snare() {
  const pulse = usePulse(['snare', 'clap', 'rim'], 6)
  const sticks = useRef<THREE.Group>(null)
  const head = useRef<THREE.Mesh>(null)

  useFrame(() => {
    if (sticks.current) sticks.current.rotation.x = -0.35 + pulse.v * 0.5
    if (head.current) head.current.position.y = 0.21 - pulse.v * 0.03
  })

  return (
    <group>
      <mesh material={toy(C.tomato)}>
        <cylinderGeometry args={[0.8, 0.8, 0.42, 40, 1, true]} />
      </mesh>
      <mesh ref={head} position={[0, 0.21, 0]} material={matte(C.cream, 0.55)}>
        <cylinderGeometry args={[0.78, 0.78, 0.02, 40]} />
      </mesh>
      <mesh position={[0, -0.21, 0]} material={matte(C.cream, 0.55)}>
        <cylinderGeometry args={[0.78, 0.78, 0.02, 40]} />
      </mesh>
      {[0.22, -0.22].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={chrome()}>
          <torusGeometry args={[0.8, 0.045, 12, 48]} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82]} material={chrome()}>
            <cylinderGeometry args={[0.03, 0.03, 0.44, 8]} />
          </mesh>
        )
      })}
      <group ref={sticks} position={[0, 0.35, 0.1]}>
        {[-1, 1].map((s) => (
          <group key={s} rotation={[0, s * 0.45, 0]} position={[s * 0.1, 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.2]} material={toy(C.wood)}>
              <cylinderGeometry args={[0.035, 0.05, 1.9, 10]} />
            </mesh>
            <mesh position={[0, 0, -0.76]} scale={[1, 1, 1.4]} material={toy(C.wood)}>
              <sphereGeometry args={[0.05, 12, 12]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
