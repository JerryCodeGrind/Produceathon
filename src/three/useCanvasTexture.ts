import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

/**
 * Draws into a 2D canvas and wraps it as a texture. Redraws once web fonts
 * are ready (so labels use the site's fonts) and whenever `deps` change.
 */
export function useCanvasTexture(width: number, height: number, draw: Draw, deps: unknown[] = []) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return tex
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height])

  useEffect(() => {
    const canvas = texture.image as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    const paint = () => {
      ctx.clearRect(0, 0, width, height)
      draw(ctx, width, height)
      texture.needsUpdate = true
    }
    paint()
    let alive = true
    document.fonts?.ready.then(() => alive && paint())
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texture, ...deps])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}
