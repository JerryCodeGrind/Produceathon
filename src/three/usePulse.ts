import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { onTrigger } from '../audio/bus'

export type Pulse = { v: number; hits: number; sound: string }

/**
 * Returns a mutable pulse that jumps to ~1 whenever one of `sounds` plays and
 * decays back to 0. Read `pulse.v` inside useFrame to animate on the beat.
 */
export function usePulse(sounds: string[], decay = 5) {
  const pulse = useRef<Pulse>({ v: 0, hits: 0, sound: '' })
  const key = sounds.join(',')
  useEffect(() => {
    const set = new Set(key.split(','))
    return onTrigger((id, velocity) => {
      if (set.has(id) || (set.has('custom') && id.startsWith('custom:'))) {
        pulse.current.v = Math.max(pulse.current.v, 0.5 + velocity * 0.5)
        pulse.current.hits++
        pulse.current.sound = id
      }
    })
  }, [key])
  useFrame((_, dt) => {
    pulse.current.v = Math.max(0, pulse.current.v - dt * decay)
  })
  return pulse.current
}
