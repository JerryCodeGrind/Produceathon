import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

type MouseParallaxProps = {
  strength?: number
  isEnabled?: boolean
  shouldLookAtCenter?: boolean
  dampingFactor?: number
  /** where the camera looks (defaults to the origin) */
  target?: [number, number, number]
}

/**
 * Camera parallax based on mouse position. Adapted from the snippet you sent,
 * with two tweaks: the mouse lives in a ref (no React re-render on every
 * mousemove) and damping is frame-rate independent.
 */
export default function MouseParallax({
  strength = 0.5,
  isEnabled = true,
  shouldLookAtCenter = true,
  dampingFactor = 0.1,
  target = [0, 0, 0],
}: MouseParallaxProps) {
  const { camera } = useThree()
  const mouse = useRef<[number, number]>([0, 0])
  const [initial] = useState(() => camera.position.clone())
  const [lookAt] = useState(() => new THREE.Vector3())

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouse.current = [(e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1]
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame((_, delta) => {
    if (!isEnabled) return
    const k = 1 - Math.pow(1 - dampingFactor, delta * 60)
    const targetX = initial.x - mouse.current[0] * strength
    const targetY = initial.y + mouse.current[1] * strength
    camera.position.x += (targetX - camera.position.x) * k
    camera.position.y += (targetY - camera.position.y) * k
    if (shouldLookAtCenter) camera.lookAt(lookAt.set(...target))
  })

  return null
}
