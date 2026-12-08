import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CameraControls, ContactShadows, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { ZONES } from '../data/venue'
import { usePulse } from '../three/usePulse'
import { chrome, glow, matte, toy } from '../three/materials'
import { useCanvasTexture } from '../three/useCanvasTexture'
import { C } from '../three/instruments/palette'
import Speaker from '../three/instruments/Speaker'

const W = 16
const D = 11

/* ── architecture ─────────────────────────────────────────── */

function Floor() {
  const planks = useCanvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#e6c49a'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = `rgba(120, 70, 30, ${0.04 + ((y / 64) % 3) * 0.02})`
      ctx.fillRect(0, y, w, 64)
      ctx.fillStyle = 'rgba(90, 50, 20, 0.25)'
      ctx.fillRect(0, y, w, 2)
      const off = ((y / 64) % 2) * 180
      for (let x = off; x < w; x += 360) ctx.fillRect(x, y, 2, 64)
    }
  })
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping
  planks.repeat.set(3, 2)
  return (
    <group>
      <RoundedBox args={[W, 0.5, D]} radius={0.12} position={[0, -0.25, 0]} material={matte('#3b2f55', 0.9)} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <planeGeometry args={[W - 0.2, D - 0.2]} />
        <meshStandardMaterial map={planks} roughness={0.7} />
      </mesh>
    </group>
  )
}

function BrickWall() {
  const bricks = useCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d9c8b8'
    ctx.fillRect(0, 0, w, h)
    const bw = 96
    const bh = 40
    for (let row = 0; row * bh < h; row++) {
      for (let x = -bw; x < w; x += bw) {
        const ox = row % 2 ? bw / 2 : 0
        const tint = 150 + ((row * 7 + x) % 5) * 9
        ctx.fillStyle = `rgb(${tint + 50}, ${tint - 50}, ${tint - 70})`
        ctx.fillRect(x + ox + 3, row * bh + 3, bw - 6, bh - 6)
      }
    }
  })
  const neon = useCanvasTexture(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.font = '800 150px "Bricolage Grotesque Variable", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = '#ff4fa3'
    ctx.shadowBlur = 30
    ctx.fillStyle = '#ffd1ec'
    ctx.fillText('make noise', w / 2, h / 2 + 8)
  })
  bricks.wrapS = bricks.wrapT = THREE.RepeatWrapping
  bricks.repeat.set(2.5, 1.5)
  return (
    <group position={[-W / 2 + 0.15, 2, 0]}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[D - 0.3, 4, 0.3]} />
        <meshStandardMaterial map={bricks} roughness={0.9} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0.2, 0.9, 2]}>
        <planeGeometry args={[4, 1]} />
        <meshBasicMaterial map={neon} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}

function WindowWall() {
  const glass = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#bfe6ff',
        transparent: true,
        opacity: 0.18,
        roughness: 0.05,
        metalness: 0,
        depthWrite: false,
      }),
    [],
  )
  const panes = 8
  return (
    <group position={[0, 2, -D / 2 + 0.1]}>
      <mesh material={glass}>
        <boxGeometry args={[W - 0.4, 4, 0.05]} />
      </mesh>
      {Array.from({ length: panes + 1 }, (_, i) => (
        <mesh key={i} position={[-W / 2 + 0.2 + (i * (W - 0.4)) / panes, 0, 0]} material={matte(C.inkDeep, 0.5)}>
          <boxGeometry args={[0.1, 4, 0.14]} />
        </mesh>
      ))}
      {[-2, 2].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={matte(C.inkDeep, 0.5)}>
          <boxGeometry args={[W - 0.3, 0.12, 0.16]} />
        </mesh>
      ))}
    </group>
  )
}

/** Toronto skyline outside the windows, CN Tower included. */
function Skyline() {
  const buildings = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; d: number; c: string }[] = []
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const cols = ['#6d5aa6', '#7d66b8', '#5c4a92', '#8a74c4', '#4f3f80']
    for (let i = 0; i < 26; i++) {
      out.push({
        x: -13 + i * 1.05 + rnd() * 0.4,
        z: -9 - rnd() * 6,
        w: 0.7 + rnd() * 0.9,
        h: 2 + rnd() * 6.5,
        d: 0.8 + rnd(),
        c: cols[Math.floor(rnd() * cols.length)],
      })
    }
    return out
  }, [])
  const windowMat = useMemo(() => glow('#ffd88a', 0.9), [])
  return (
    <group>
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, b.h / 2 - 1, b.z]}>
          <mesh material={matte(b.c, 0.85)}>
            <boxGeometry args={[b.w, b.h, b.d]} />
          </mesh>
          {i % 3 === 0 && (
            <mesh position={[0, b.h * 0.2, b.d / 2 + 0.01]} material={windowMat}>
              <planeGeometry args={[b.w * 0.5, 0.12]} />
            </mesh>
          )}
        </group>
      ))}
      {/* CN Tower */}
      <group position={[5.2, -1, -13]}>
        <mesh position={[0, 5.5, 0]} material={matte('#e9e1f5', 0.6)}>
          <cylinderGeometry args={[0.12, 0.42, 11, 3]} />
        </mesh>
        <mesh position={[0, 8.2, 0]} material={matte('#e9e1f5', 0.6)}>
          <sphereGeometry args={[0.55, 24, 16]} />
        </mesh>
        <mesh position={[0, 8.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={glow('#ff5b3a', 0.6)}>
          <torusGeometry args={[0.56, 0.08, 8, 32]} />
        </mesh>
        <mesh position={[0, 9.3, 0]} material={matte('#e9e1f5', 0.6)}>
          <cylinderGeometry args={[0.18, 0.22, 0.5, 16]} />
        </mesh>
        <mesh position={[0, 11.3, 0]} material={matte('#e9e1f5', 0.6)}>
          <cylinderGeometry args={[0.03, 0.08, 3.6, 8]} />
        </mesh>
        <mesh position={[0, 13.15, 0]} material={glow('#ff5b3a', 2)}>
          <sphereGeometry args={[0.07, 8, 8]} />
        </mesh>
      </group>
      {/* sun */}
      <mesh position={[-5, 4.5, -18]} material={glow('#ffb36b', 1.2)}>
        <circleGeometry args={[2.2, 48]} />
      </mesh>
    </group>
  )
}

/* ── furniture ────────────────────────────────────────────── */

function Person({ position, color, rot = 0, sitting = false, phase = 0 }: { position: [number, number, number]; color: string; rot?: number; sitting?: boolean; phase?: number }) {
  const g = useRef<THREE.Group>(null)
  const pulse = usePulse(['kick', 'snare', 'clap'], 6)
  useFrame((state) => {
    if (!g.current) return
    const t = state.clock.elapsedTime
    g.current.position.y = position[1] + Math.abs(Math.sin(t * 2.2 + phase)) * 0.06 + pulse.v * 0.08
    g.current.rotation.z = Math.sin(t * 1.1 + phase) * 0.06
  })
  const bodyH = sitting ? 0.5 : 0.75
  return (
    <group ref={g} position={position} rotation={[0, rot, 0]}>
      <mesh position={[0, bodyH / 2 + 0.1, 0]} material={toy(color)}>
        <capsuleGeometry args={[0.2, bodyH - 0.2, 6, 14]} />
      </mesh>
      <mesh position={[0, bodyH + 0.42, 0]} material={toy('#f3c9a5')}>
        <sphereGeometry args={[0.2, 20, 16]} />
      </mesh>
      {/* headphones */}
      <mesh position={[0, bodyH + 0.46, 0]} rotation={[0, Math.PI / 2, 0]} material={toy(C.ink)}>
        <torusGeometry args={[0.21, 0.035, 8, 20, Math.PI]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.21, bodyH + 0.4, 0]} rotation={[0, 0, Math.PI / 2]} material={toy(C.tomato)}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 14]} />
        </mesh>
      ))}
    </group>
  )
}

function Laptop({ position, color, rot = 0 }: { position: [number, number, number]; color: string; rot?: number }) {
  const screen = useMemo(() => glow(color, 0.6), [color])
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <RoundedBox args={[0.6, 0.03, 0.42]} radius={0.01} material={chrome('#c8c4d4')} />
      <group position={[0, 0.2, -0.2]} rotation={[-0.25, 0, 0]}>
        <RoundedBox args={[0.6, 0.4, 0.025]} radius={0.01} material={chrome('#c8c4d4')} />
        <mesh position={[0, 0, 0.014]} material={screen}>
          <planeGeometry args={[0.54, 0.34]} />
        </mesh>
      </group>
    </group>
  )
}

function Table({ position, length = 4.4 }: { position: [number, number, number]; length?: number }) {
  return (
    <group position={position}>
      <RoundedBox args={[length, 0.08, 1.2]} radius={0.03} position={[0, 0.75, 0]} material={toy('#fff7ea', { roughness: 0.5 })} />
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (length / 2 - 0.15), 0.37, sz * 0.48]} material={matte(C.inkDeep)}>
            <cylinderGeometry args={[0.035, 0.035, 0.74, 8]} />
          </mesh>
        )),
      )}
    </group>
  )
}

function Chair({ position, color, rot = 0 }: { position: [number, number, number]; color: string; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <RoundedBox args={[0.45, 0.08, 0.45]} radius={0.03} position={[0, 0.45, 0]} material={toy(color)} />
      <RoundedBox args={[0.45, 0.45, 0.07]} radius={0.03} position={[0, 0.7, 0.2]} material={toy(color)} />
      <mesh position={[0, 0.22, 0]} material={matte(C.inkDeep)}>
        <cylinderGeometry args={[0.03, 0.03, 0.44, 8]} />
      </mesh>
    </group>
  )
}

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.25, 0]} material={toy(C.tomato)}>
        <cylinderGeometry args={[0.25, 0.2, 0.5, 20]} />
      </mesh>
      {[
        [0, 0.85, 0, 0.38],
        [0.18, 1.1, 0.05, 0.28],
        [-0.16, 1.05, -0.08, 0.3],
        [0, 1.35, 0, 0.24],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} material={toy(i % 2 ? '#4fbf7a' : '#3aa866', { roughness: 0.6 })}>
          <sphereGeometry args={[r, 16, 12]} />
        </mesh>
      ))}
    </group>
  )
}

/* ── zones ────────────────────────────────────────────────── */

function Stage() {
  const screen = useCanvasTexture(1024, 576, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#ff5b3a')
    g.addColorStop(0.5, '#ff8ad8')
    g.addColorStop(1, '#7b5cff')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff4e6'
    ctx.font = '800 120px "Bricolage Grotesque Variable", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('LISTENING', w / 2, h / 2 - 10)
    ctx.fillText('PARTY', w / 2, h / 2 + 105)
    ctx.font = '700 34px "JetBrains Mono Variable", monospace'
    ctx.fillText('SUNDAY · 11:30', w / 2, 90)
  })
  return (
    <group position={[2.6, 0, -3.6]}>
      <RoundedBox args={[5.4, 0.35, 2.8]} radius={0.08} position={[0, 0.17, 0]} material={toy(C.ink, { roughness: 0.5 })} />
      <mesh position={[0, 2.1, -1]}>
        <planeGeometry args={[3.6, 2.02]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      <RoundedBox args={[3.8, 2.2, 0.1]} radius={0.04} position={[0, 2.1, -1.07]} material={matte(C.inkDeep)} />
      {[-2.3, 2.3].map((x) => (
        <group key={x} position={[x, 0.95, -0.6]} scale={0.55}>
          <Speaker />
        </group>
      ))}
      {/* DJ table */}
      <RoundedBox args={[1.6, 0.8, 0.6]} radius={0.05} position={[0, 0.75, 0.6]} material={toy(C.butter)} />
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[x, 1.17, 0.6]} material={matte(C.inkDeep, 0.3)}>
          <cylinderGeometry args={[0.24, 0.24, 0.03, 24]} />
        </mesh>
      ))}
      <Person position={[0, 0.35, 1.2]} color={C.grape} rot={Math.PI} phase={1} />
    </group>
  )
}

function Pods() {
  const colors = [C.mint, C.sky, C.bubble, C.butter, C.lime, C.grape]
  return (
    <group position={[-3.6, 0, 1.4]}>
      {[-1.1, 1.3].map((z, row) => (
        <group key={z} position={[0, 0, z]}>
          <Table position={[0, 0, 0]} />
          {[-1.4, 0, 1.4].map((x, i) => (
            <group key={x}>
              <Laptop position={[x, 0.8, 0.15]} color={colors[(i + row * 3) % colors.length]} rot={Math.PI} />
              <Laptop position={[x + 0.3, 0.8, -0.15]} color={colors[(i + row * 3 + 2) % colors.length]} />
              <Chair position={[x, 0, 0.9]} color={colors[(i + row) % colors.length]} />
              {(i + row) % 2 === 0 && <Person position={[x, 0.08, 0.85]} color={colors[(i + 4) % colors.length]} rot={Math.PI} sitting phase={i + row} />}
              <Chair position={[x + 0.3, 0, -0.9]} color={colors[(i + row + 3) % colors.length]} rot={Math.PI} />
            </group>
          ))}
        </group>
      ))}
    </group>
  )
}

function Booth({ position, on = true }: { position: [number, number, number]; on?: boolean }) {
  const light = useMemo(() => glow('#ff3b3b', on ? 2 : 0.2), [on])
  return (
    <group position={position}>
      <RoundedBox args={[1.8, 2.6, 0.12]} radius={0.04} position={[0, 1.3, -0.9]} material={toy('#4a3f6b', { roughness: 0.7 })} />
      {[-0.9, 0.9].map((x) => (
        <RoundedBox key={x} args={[0.12, 2.6, 1.8]} radius={0.04} position={[x, 1.3, 0]} material={toy('#4a3f6b', { roughness: 0.7 })} />
      ))}
      {/* foam */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-0.6 + (i % 4) * 0.4, 0.8 + Math.floor(i / 4) * 0.5, -0.82]} rotation={[Math.PI / 2, Math.PI / 4, 0]} material={matte('#2a2340', 0.95)}>
          <coneGeometry args={[0.22, 0.12, 4]} />
        </mesh>
      ))}
      <RoundedBox args={[2, 0.1, 2]} radius={0.03} position={[0, 2.65, 0]} material={toy('#4a3f6b')} />
      <RoundedBox args={[0.8, 0.22, 0.1]} radius={0.03} position={[0, 2.85, 0.6]} material={light} />
      {/* mic stand */}
      <mesh position={[0, 0.75, 0.1]} material={chrome()}>
        <cylinderGeometry args={[0.02, 0.02, 1.5, 8]} />
      </mesh>
      <mesh position={[0, 1.55, 0.1]} material={chrome('#d8d4e4')}>
        <capsuleGeometry args={[0.07, 0.14, 6, 12]} />
      </mesh>
      <mesh position={[0, 1.55, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1, 0.01, 6, 20]} />
        <meshStandardMaterial color="#111" />
      </mesh>
    </group>
  )
}

function Lounge() {
  return (
    <group position={[4.4, 0, 2.6]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={matte(C.bubble, 0.95)}>
        <circleGeometry args={[2, 48]} />
      </mesh>
      {/* couch */}
      <group position={[0, 0, -1.1]}>
        <RoundedBox args={[2.6, 0.4, 0.9]} radius={0.15} position={[0, 0.35, 0]} material={toy(C.butter, { roughness: 0.7 })} />
        <RoundedBox args={[2.6, 0.7, 0.3]} radius={0.12} position={[0, 0.7, -0.35]} material={toy(C.butter, { roughness: 0.7 })} />
        {[-1.3, 1.3].map((x) => (
          <RoundedBox key={x} args={[0.3, 0.6, 0.9]} radius={0.12} position={[x, 0.5, 0]} material={toy(C.butter, { roughness: 0.7 })} />
        ))}
        <Person position={[0.6, 0.2, 0]} color={C.sky} sitting phase={3} />
      </group>
      {/* beanbags */}
      {[
        [-1.2, 0.8, C.mint],
        [1.1, 1, C.grape],
      ].map(([x, z, c]) => (
        <mesh key={x as number} position={[x as number, 0.3, z as number]} scale={[1, 0.6, 1]} material={toy(c as string, { roughness: 0.8 })}>
          <sphereGeometry args={[0.55, 24, 16]} />
        </mesh>
      ))}
      <mesh position={[0, 0.25, 0.2]} material={toy('#fff7ea')}>
        <cylinderGeometry args={[0.5, 0.5, 0.08, 28]} />
      </mesh>
      <Plant position={[-1.8, 0, -1.4]} scale={1.2} />
    </group>
  )
}

function Fuel() {
  return (
    <group position={[6.6, 0, -1.6]}>
      <RoundedBox args={[1.1, 1, 3.6]} radius={0.06} position={[0, 0.5, 0]} material={toy(C.sky, { roughness: 0.5 })} />
      <RoundedBox args={[1.2, 0.08, 3.7]} radius={0.03} position={[0, 1.02, 0]} material={toy('#fff7ea')} />
      {/* pizza boxes */}
      {[0, 0.12, 0.24].map((y, i) => (
        <RoundedBox key={y} args={[0.7, 0.1, 0.7]} radius={0.02} position={[0, 1.12 + y, -1 + i * 0.05]} material={matte('#e7c38f')} />
      ))}
      {/* coffee machine */}
      <RoundedBox args={[0.6, 0.7, 0.5]} radius={0.05} position={[0, 1.4, 0.6]} material={toy(C.ink)} />
      <mesh position={[0.31, 1.45, 0.6]} rotation={[0, 0, Math.PI / 2]} material={glow(C.lime, 1)}>
        <circleGeometry args={[0.06, 12]} />
      </mesh>
      {/* cups */}
      {[1.2, 1.35, 1.5].map((z) => (
        <mesh key={z} position={[0.1, 1.13, z]} material={toy(C.cream)}>
          <cylinderGeometry args={[0.06, 0.05, 0.14, 12]} />
        </mesh>
      ))}
      <Person position={[-0.9, 0, 0.2]} color={C.tomato} rot={Math.PI / 2} phase={5} />
    </group>
  )
}

/* ── pins + camera ────────────────────────────────────────── */

/** Projects each zone's pin into screen space and moves the DOM pins (rendered by the page). */
function PinTracker({ els }: { els: RefObject<(HTMLElement | null)[]> }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    ZONES.forEach((z, i) => {
      const el = els.current?.[i]
      if (!el) return
      v.set(...z.pin).project(camera)
      const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`
      el.style.opacity = visible ? '1' : '0'
    })
  })
  return null
}

const HOME_VIEW: [number, number, number, number, number, number] = [14.5, 13.5, 17.5, 0, -0.6, -0.2]

export default function VenueScene({ active, pinEls }: { active: string | null; pinEls: RefObject<(HTMLElement | null)[]> }) {
  const controls = useRef<CameraControls>(null)
  // On tall/narrow screens the horizontal field of view shrinks, so pull the camera back.
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))
  const pullBack = Math.round(Math.min(2.1, Math.max(1, 1.3 / aspect)) * 20) / 20

  useEffect(() => {
    const c = controls.current
    if (!c) return
    const zone = ZONES.find((z) => z.id === active)
    const [px, py, pz, tx, ty, tz] = zone?.view ?? HOME_VIEW
    const k = zone ? 1 + (pullBack - 1) * 0.6 : pullBack
    c.setLookAt(tx + (px - tx) * k, ty + (py - ty) * k, tz + (pz - tz) * k, tx, ty, tz, true)
  }, [active, pullBack])

  return (
    <>
      <hemisphereLight args={['#ffe9d6', '#5b4a8a', 1.1]} />
      <directionalLight position={[-6, 10, -8]} intensity={2.2} color="#ffb98a" />
      <directionalLight position={[8, 9, 10]} intensity={1.2} color="#fff6ea" />
      <CameraControls
        ref={controls}
        minDistance={4}
        maxDistance={60}
        minPolarAngle={0.2}
        maxPolarAngle={1.35}
        smoothTime={0.6}
      />
      <Skyline />
      <Floor />
      <BrickWall />
      <WindowWall />
      <Stage />
      <Pods />
      <Booth position={[-6.3, 0, -3.6]} />
      <Booth position={[-4.2, 0, -3.6]} on={false} />
      <Lounge />
      <Fuel />
      <Plant position={[-7, 0, 4.6]} />
      <Plant position={[7.2, 0, 4.4]} scale={0.9} />
      <Plant position={[0.2, 0, -4.7]} scale={0.8} />
      <Person position={[0.8, 0, 0.9]} color={C.lime} rot={-0.6} phase={2} />
      <Person position={[1.6, 0, -1.2]} color={C.bubble} rot={2.6} phase={4} />
      <Person position={[2.2, 0, -1]} color={C.mint} rot={-2.2} phase={0.5} />
      <ContactShadows position={[0, 0.02, 0]} scale={[W, D]} resolution={1024} opacity={0.45} blur={2.2} far={3} frames={1} color="#2a1a3a" />
      <PinTracker els={pinEls} />
    </>
  )
}
