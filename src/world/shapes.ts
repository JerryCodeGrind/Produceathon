/**
 * The shapes the particle field forms, one per section. Each is a list of
 * points (x, y, z, w) about 5 units across, built in a flat "floor" plane
 * (x/z) or standing up (y). The field tilts and spins them (see SHAPES).
 *
 * w says how a point moves on its own: 0 = still, 1.x = a rolling wave
 * across the shape, 2.x = ripples out from the centre, 3.x = breathing in
 * and out, 4.x = falling (and wrapping back to the top). The fraction is how
 * strongly.
 */

export const FIELD_W = 256
export const FIELD_ROWS = 128
/** points per shape */
export const FIELD_N = FIELD_W * FIELD_ROWS

type Gen = (out: Float32Array, rnd: () => number) => void

const TAU = Math.PI * 2

function gauss(rnd: () => number) {
  return (rnd() + rnd() + rnd() - 1.5) / 1.5
}

function put(out: Float32Array, i: number, x: number, y: number, z: number, w = 0) {
  out[i * 4] = x
  out[i * 4 + 1] = y
  out[i * 4 + 2] = z
  out[i * 4 + 3] = w
}

/** Hero: a three-armed galaxy, slowly turning behind the title. */
const galaxy: Gen = (out, rnd) => {
  for (let i = 0; i < FIELD_N; i++) {
    if (i % 9 === 0) {
      // the core
      const r = Math.abs(gauss(rnd)) * 1.4
      const a = rnd() * TAU
      put(out, i, Math.cos(a) * r, gauss(rnd) * 0.35, Math.sin(a) * r, 3.3)
      continue
    }
    const arm = i % 3
    const r = 1.2 + Math.pow(rnd(), 0.75) * 8.5
    const a = (arm / 3) * TAU + r * 0.42 + gauss(rnd) * (0.5 / (1 + r * 0.15))
    const spread = 0.25 + r * 0.04
    put(out, i, Math.cos(a) * r + gauss(rnd) * spread, gauss(rnd) * 0.18, Math.sin(a) * r + gauss(rnd) * spread, 0)
  }
}

/** About: an ocean of sound, a wide sheet of points rolling like waves. */
const ocean: Gen = (out, rnd) => {
  for (let i = 0; i < FIELD_N; i++) {
    const gx = i % FIELD_W
    const gz = Math.floor(i / FIELD_W)
    const x = (gx / (FIELD_W - 1) - 0.5) * 22 + (rnd() - 0.5) * 0.05
    const z = (gz / (FIELD_ROWS - 1) - 0.5) * 14 + (rnd() - 0.5) * 0.05
    put(out, i, x, 0, z, 1.95)
  }
}

/** Schedule: the clockwork of a day, rings and 24 hour ticks. */
const clockwork: Gen = (out, rnd) => {
  const rings = [2.0, 3.3, 4.6]
  for (let i = 0; i < FIELD_N; i++) {
    const k = i % 10
    if (k < 6) {
      const r = rings[k % 3] + gauss(rnd) * 0.05
      const a = rnd() * TAU
      put(out, i, Math.cos(a) * r, gauss(rnd) * 0.04, Math.sin(a) * r)
    } else if (k < 9) {
      // hour ticks, longer every six hours
      const h = Math.floor(rnd() * 24)
      const long = h % 6 === 0
      const a = (h / 24) * TAU + gauss(rnd) * 0.012
      const r = 5.0 + rnd() * (long ? 1.1 : 0.55)
      put(out, i, Math.cos(a) * r, gauss(rnd) * 0.03, Math.sin(a) * r)
    } else {
      // a little sun riding the middle ring
      const a = 0.6 + gauss(rnd) * 0.1
      const r = 3.3 + gauss(rnd) * 0.18
      put(out, i, Math.cos(a) * r, gauss(rnd) * 0.18, Math.sin(a) * r, 3.4)
    }
  }
}

/**
 * Listening party: rings of sound spreading slowly across the floor around
 * the deck, and a few specks of dust hanging in the dark above.
 */
const haze: Gen = (out, rnd) => {
  for (let i = 0; i < FIELD_N; i++) {
    if (i % 5 === 0) {
      put(out, i, gauss(rnd) * 6, rnd() * 5 - 1, gauss(rnd) * 2.6, 3.1)
      continue
    }
    const ring = Math.floor(rnd() * 12)
    const r = 2.2 + ring * 0.42 + gauss(rnd) * 0.04
    const a = rnd() * TAU
    put(out, i, Math.cos(a) * r, -0.3, Math.sin(a) * r, 2.5)
  }
}

/**
 * Prizes: soft rays of light fanning out behind the winners (built flat and
 * stood up by the tilt, so the spin turns it like a slow sunburst), with a
 * little glitter falling through it.
 */
const rays: Gen = (out, rnd) => {
  const RAYS = 26
  for (let i = 0; i < FIELD_N; i++) {
    if (i % 5 === 0) {
      // glitter, drifting down
      // (shape z ends up as screen height once the tilt stands the rays up)
      put(out, i, (rnd() - 0.5) * 10, (rnd() - 0.5) * 4, rnd() * 9 - 4.5, 4.5 + rnd() * 0.4)
      continue
    }
    const ray = Math.floor(rnd() * RAYS)
    const d = 1.2 + Math.pow(rnd(), 1.7) * 5
    // each ray widens a little as it goes out
    const a = (ray / RAYS) * TAU + gauss(rnd) * (0.012 + d * 0.006)
    put(out, i, Math.cos(a) * d, gauss(rnd) * 0.04, Math.sin(a) * d, 3.05)
  }
}

/** Venue: the city outside the window, towers of points and the CN Tower. */
const city: Gen = (out, rnd) => {
  type Tower = { x: number; z: number; w: number; d: number; h: number }
  const towers: Tower[] = []
  let seed = 5
  const r2 = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      if (r2() < 0.25) continue
      const c = 1 - Math.hypot(gx, gz) / 7
      towers.push({ x: gx * 1.25, z: gz * 1.25, w: 0.35 + r2() * 0.35, d: 0.35 + r2() * 0.35, h: 0.3 + Math.max(0, c) * 4 * (0.4 + r2()) })
    }
  }
  for (let i = 0; i < FIELD_N; i++) {
    const k = i % 16
    if (k === 0) {
      // the CN Tower
      const h = rnd()
      const y = h * 10.5
      let r = 0.28 * (1 - h) + 0.05
      if (y > 6.6 && y < 7.3) r = 0.62
      const a = rnd() * TAU
      put(out, i, 4.2 + Math.cos(a) * r, y - 2.5, -1.4 + Math.sin(a) * r)
    } else if (k < 3) {
      // the street grid
      const along = (rnd() - 0.5) * 14
      const line = (Math.floor(rnd() * 12) - 5.5) * 1.25
      if (k === 1) put(out, i, along, -2.5, line, 0)
      else put(out, i, line, -2.5, along * 0.75, 0)
    } else {
      const t = towers[Math.floor(rnd() * towers.length)]
      // points on the edges of the tower, with some on the faces
      const edge = rnd() < 0.6
      const y = rnd() * t.h
      let x: number
      let z: number
      if (edge) {
        x = t.x + (rnd() < 0.5 ? -t.w : t.w) / 2
        z = t.z + (rnd() < 0.5 ? -t.d : t.d) / 2
      } else {
        const face = rnd() < 0.5
        x = t.x + (face ? (rnd() - 0.5) * t.w : (rnd() < 0.5 ? -t.w : t.w) / 2)
        z = t.z + (face ? (rnd() < 0.5 ? -t.d : t.d) / 2 : (rnd() - 0.5) * t.d)
      }
      put(out, i, x, y - 2.5, z)
    }
  }
}

/** Team: two strands wound together, people making something together. */
const helix: Gen = (out, rnd) => {
  for (let i = 0; i < FIELD_N; i++) {
    const k = i % 6
    const y = (rnd() - 0.5) * 12
    const a = y * 0.75
    if (k < 4) {
      const s = k % 2 === 0 ? 0 : Math.PI
      const r = 1.7 + gauss(rnd) * 0.06
      put(out, i, Math.cos(a + s) * r, y, Math.sin(a + s) * r)
    } else {
      // rungs every half unit
      const ry = Math.round(y * 2) / 2
      const ra = ry * 0.75
      const t = rnd() * 2 - 1
      put(out, i, Math.cos(ra) * 1.7 * t, ry + gauss(rnd) * 0.02, Math.sin(ra) * 1.7 * t, 3.2)
    }
  }
}

/** FAQ: a bubble inside a bubble, breathing. */
const sphere: Gen = (out, rnd) => {
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < FIELD_N; i++) {
    const inner = i % 5 === 0
    const n = inner ? FIELD_N / 5 : FIELD_N
    const k = inner ? i / 5 : i
    const y = 1 - (k / (n - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const a = k * golden
    const R = inner ? 2.1 : 4.4
    const j = 1 + gauss(rnd) * 0.01
    put(out, i, Math.cos(a) * r * R * j, y * R * j, Math.sin(a) * r * R * j, 3.5)
  }
}

/** Apply: ripples spreading slowly across the floor under the form. */
const ripples: Gen = (out, rnd) => {
  for (let i = 0; i < FIELD_N; i++) {
    const ring = Math.floor(rnd() * 14)
    const r = 0.5 + ring * 0.45 + gauss(rnd) * 0.03
    const a = rnd() * TAU
    put(out, i, Math.cos(a) * r, 0, Math.sin(a) * r, 2.6)
  }
}

export type ShapeDef = {
  gen: Gen
  /** tilt toward the camera (radians about x) */
  tilt: number
  /** turns per second about the shape's own up axis, in radians */
  spin: number
  /** where it sits: behind the scene (on its section's side), in the middle, or wide across */
  place: 'side' | 'centre' | 'wide'
  /** distance from the camera */
  depth: number
  y: number
  /** for 'side': how far out to the side, as a share of the half-width (default 0.44) */
  right?: number
  /** how strongly it shows (default 1) */
  alpha?: number
  /** false to leave it out on phones (for pages with no scene slot to put it in) */
  phone?: boolean
}

/** One shape per station name, in the order they're packed into the texture. */
export const SHAPES: Record<string, ShapeDef> = {
  studio: { gen: galaxy, tilt: 1.12, spin: 0.035, place: 'centre', depth: 22, y: -0.6 },
  waves: { gen: ocean, tilt: 0.32, spin: 0, place: 'wide', depth: 15, y: -3.1 },
  dial: { gen: clockwork, tilt: 1.28, spin: 0.05, place: 'side', depth: 16, y: 0 },
  turntable: { gen: haze, tilt: 0.42, spin: 0.03, place: 'side', depth: 13, y: -0.9, right: 0.38, alpha: 0.7 },
  awards: { gen: rays, tilt: 1.5708, spin: 0.04, place: 'side', depth: 18, y: 0.9, right: 0.48, alpha: 0.5 },
  venue: { gen: city, tilt: 0.42, spin: 0.04, place: 'side', depth: 18, y: -0.6 },
  portrait: { gen: helix, tilt: 0.28, spin: 0.35, place: 'side', depth: 16, y: 0 },
  orbs: { gen: sphere, tilt: 0.3, spin: 0.12, place: 'side', depth: 17, y: 0 },
  apply: { gen: ripples, tilt: 0.36, spin: 0.05, place: 'centre', depth: 14, y: -4.4, alpha: 0.5, phone: false },
}
export const SHAPE_ORDER = Object.keys(SHAPES)

/** Every shape packed into one RGBA float texture, FIELD_ROWS rows each. */
export function buildShapeData() {
  const data = new Float32Array(FIELD_W * FIELD_ROWS * SHAPE_ORDER.length * 4)
  SHAPE_ORDER.forEach((name, k) => {
    let seed = 1 + k * 7919
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out = new Float32Array(FIELD_N * 4)
    SHAPES[name].gen(out, rnd)
    // shuffle, so that during a morph neighbours in one shape scatter across the next
    for (let i = FIELD_N - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      for (let c = 0; c < 4; c++) {
        const t = out[i * 4 + c]
        out[i * 4 + c] = out[j * 4 + c]
        out[j * 4 + c] = t
      }
    }
    data.set(out, k * FIELD_N * 4)
  })
  return data
}
