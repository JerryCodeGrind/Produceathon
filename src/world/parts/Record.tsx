import { forwardRef, useMemo } from 'react'
import * as THREE from 'three'
import { useCanvasTexture } from '../../three/useCanvasTexture'

export const RECORD_R = 1.6
const LABEL_R = 0.56

type Props = {
  title: string
  sub?: string
  color: string
  ink?: string
}

/**
 * A 12" record lying flat in the XZ plane (centre at the origin), with real
 * grooves and a printed centre label. Spin it by rotating the group on Y.
 */
const Record = forwardRef<THREE.Group, Props>(function Record({ title, sub = '33⅓ RPM', color, ink = '#F4F3F0' }, ref) {
  const grooves = useCanvasTexture(1024, 1024, (ctx, w, h) => {
    const c = w / 2
    ctx.fillStyle = '#111113'
    ctx.fillRect(0, 0, w, h)
    // fine grooves, with a couple of gaps between "tracks"
    for (let r = c * 0.38; r < c * 0.98; r += 2.2) {
      const gap = [0.55, 0.7, 0.84].some((g) => Math.abs(r / c - g) < 0.006)
      ctx.strokeStyle = gap ? 'rgba(255,255,255,0.02)' : `rgba(255,255,255,${0.035 + Math.random() * 0.03})`
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(c, c, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    // a soft sheen across the vinyl
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0.3, 'rgba(255,255,255,0)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.07)')
    g.addColorStop(0.7, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(c, c, c * 0.98, 0, Math.PI * 2)
    ctx.fill()
  })

  const label = useCanvasTexture(
    512,
    512,
    (ctx, w) => {
      const c = w / 2
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(c, c, c, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.font = '600 52px "Geist Variable", sans-serif'
      ctx.fillText(title, c, c - 70, w * 0.78)
      ctx.font = '500 22px "Geist Mono Variable", monospace'
      ctx.globalAlpha = 0.7
      ctx.fillText(sub.toUpperCase(), c, c + 96)
      ctx.fillText('PRODUCEATHON', c, c + 128)
      ctx.globalAlpha = 1
      // spindle hole
      ctx.fillStyle = '#0c0c0d'
      ctx.beginPath()
      ctx.arc(c, c, 12, 0, Math.PI * 2)
      ctx.fill()
    },
    [title, sub, color, ink],
  )

  const mats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: '#0d0d0e', roughness: 0.4 })
    const face = new THREE.MeshPhysicalMaterial({ map: grooves, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.3 })
    return [side, face, face]
  }, [grooves])

  return (
    <group ref={ref}>
      <mesh material={mats}>
        <cylinderGeometry args={[RECORD_R, RECORD_R, 0.03, 128]} />
      </mesh>
      <mesh position={[0, 0.017, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[LABEL_R, 64]} />
        <meshStandardMaterial map={label} roughness={0.7} />
      </mesh>
    </group>
  )
})

export default Record
