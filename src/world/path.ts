import { useMemo } from 'react'
import * as THREE from 'three'
import { CAM_DIST } from './frame'

/** How far apart the stations are along the flight path. */
export const SPACING = 64

/** Station 0 sits at the origin; the rest wind off into the distance. */
export function stationPos(i: number) {
  if (i === 0) return new THREE.Vector3(0, 0, 0)
  return new THREE.Vector3(Math.sin(i * 1.7) * 10, Math.cos(i * 1.1) * 4 - 1, -i * SPACING)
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
