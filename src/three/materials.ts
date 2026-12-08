import * as THREE from 'three'

const cache = new Map<string, THREE.Material>()

type SatinOpts = { roughness?: number; metalness?: number; clearcoat?: number; emissive?: string; emissiveIntensity?: number }

/** Satin-finish plastic (think studio gear, not toys), cached so identical colours share one material. */
export function satin(color: string, opts: SatinOpts = {}) {
  const key = `satin:${color}:${JSON.stringify(opts)}`
  let m = cache.get(key) as THREE.MeshPhysicalMaterial | undefined
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: opts.roughness ?? 0.52,
      metalness: opts.metalness ?? 0,
      clearcoat: opts.clearcoat ?? 0.12,
      clearcoatRoughness: 0.55,
      emissive: opts.emissive ?? '#000000',
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    })
    cache.set(key, m)
  }
  return m
}

/** Brushed aluminium for panels and housings. */
export function metal(color = '#C9CBCF', roughness = 0.38) {
  const key = `metal:${color}:${roughness}`
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.85 })
    cache.set(key, m)
  }
  return m
}

/** Matte material for rubbery/clay parts. */
export function matte(color: string, roughness = 0.75) {
  const key = `matte:${color}:${roughness}`
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 })
    cache.set(key, m)
  }
  return m
}

/** Shiny chrome for rims, strings, hardware. */
export function chrome(color = '#e6e7ea') {
  const key = `chrome:${color}`
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 1 })
    cache.set(key, m)
  }
  return m
}

/** Unique (non-cached) glowing material, for things that flash on the beat. */
export function glow(color: string, intensity = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.4,
  })
}
