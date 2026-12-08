import { useMemo } from 'react'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'

/** Every station is framed by a camera this far away, with this lens. */
export const CAM_DIST = 10
export const FOV = 35

export const VIOLET = '#6A4CFF'
export const VIOLET_SOFT = '#A996FF'

/** Half the visible width and height at a station's centre plane. */
export function frameSize(width: number, height: number) {
  const hh = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_DIST
  const aspect = width / Math.max(1, height)
  return { hw: hh * aspect, hh, aspect, portrait: aspect < 0.9 }
}

export function useFrameSize() {
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  return useMemo(() => frameSize(width, height), [width, height])
}

/**
 * Where a station's centrepiece sits: to the right of the text on wide
 * screens. On tall screens it's centred and smaller, and the world moves it
 * into the section's .stage__art slot.
 */
export function useSide(fraction = 0.44) {
  const f = useFrameSize()
  return useMemo(
    () =>
      f.portrait
        ? { x: 0, y: 0, s: Math.min(0.62, f.hw / 3.3), portrait: true }
        : { x: f.hw * fraction, y: -0.1, s: Math.min(1, f.hw / 5.8), portrait: false },
    [f, fraction],
  )
}

/**
 * The canvas listens on the whole page, so a click on a button that happens
 * to sit over a 3D object reaches both. 3D handlers bail out for UI clicks.
 */
export function fromUi(e: ThreeEvent<PointerEvent | MouseEvent>) {
  const target = e.nativeEvent.target as Element | null
  return !!target?.closest?.('a, button, input, textarea, select, label, summary, [data-ui]')
}

export function setGrabbing(on: boolean) {
  document.body.classList.toggle('is-grabbing', on)
}

/** Shows a pointing hand while the mouse is over something clickable in 3D. */
export function setPointing(on: boolean) {
  document.body.classList.toggle('is-pointing', on)
}
