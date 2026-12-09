import { useMemo } from 'react'
import * as THREE from 'three'
import { CAM_DIST } from './frame'

/** How far apart the stations are along the flight path. */
export const SPACING = 64

/**
 * Station 0 sits at the origin; the rest go straight ahead into the distance,
 * gently rising and dipping. The path never swings sideways, so whatever you
 * pass on the right stays on the right, clear of the text.
 */
export function stationPos(i: number) {
  if (i === 0) return new THREE.Vector3(0, 0, 0)
  return new THREE.Vector3(0, Math.cos(i * 1.1) * 3 - 0.8, -i * SPACING)
}

/** The camera's path past every station, and the points it looks at on the way. */
export function usePath(count: number) {
  return useMemo(() => {
    const look = Array.from({ length: Math.max(1, count) }, (_, i) => stationPos(i))
    if (look.length < 2) return null
    const cam = look.map((p) => p.clone().add(new THREE.Vector3(0, 0, CAM_DIST)))
    return { look: new THREE.CatmullRomCurve3(look), cam: new THREE.CatmullRomCurve3(cam) }
  }, [count])
}
