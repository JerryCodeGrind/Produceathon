import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { EVENT } from '../data/event'
import { VIBES, VIBE_ORDER, useVibe } from '../store/vibe'
import { useJam } from '../store/jam'
import { onTrigger } from '../audio/bus'
import { audio } from '../audio'
import type { Pop } from './HeroScene'
import './Hero.css'

// WebGL only exists in the browser, so skip this on the server
const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

function useCountdown(iso: string) {
  // null until mounted: the server's clock would never match the visitor's
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  if (now === null) return { d: 0, text: '---:--:--:--', live: false }
  const diff = Math.max(0, new Date(iso).getTime() - now)
  const d = Math.floor(diff / 86_400_000)
  const h = Math.floor(diff / 3_600_000) % 24
  const m = Math.floor(diff / 60_000) % 60
  const s = Math.floor(diff / 1000) % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return { d, text: `${String(d).padStart(3, '0')}:${pad(h)}:${pad(m)}:${pad(s)}`, live: diff === 0 }
}

const LETTERS = 'PRODUCEATHON'.split('')

export default function Hero() {
  const vibeId = useVibe((s) => s.vibe)
  const setVibe = useVibe((s) => s.setVibe)
  const vibe = VIBES[vibeId]
  const playing = useJam((s) => s.playing)
  const [pops, setPops] = useState<(Pop & { id: number })[]>([])
  const popId = useRef(0)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const countdown = useCountdown(EVENT.startsAt)

  const onPop = useCallback((p: Pop) => {
    const rect = sectionRef.current?.getBoundingClientRect()
    const id = ++popId.current
    setPops((all) => [...all.slice(-6), { ...p, x: p.x - (rect?.left ?? 0), y: p.y - (rect?.top ?? 0), id }])
    setTimeout(() => setPops((all) => all.filter((x) => x.id !== id)), 1100)
  }, [])

  // The title thumps on kicks and a random letter hops on snares/claps.
  useEffect(
    () =>
      onTrigger((id) => {
        const title = titleRef.current
        if (!title) return
        if (id === 'kick' || id === 'bass') {
          title.classList.remove('thump')
          void title.offsetWidth
          title.classList.add('thump')
        }
        if (id === 'snare' || id === 'clap') {
          const letters = title.querySelectorAll<HTMLSpanElement>('.hero__letter')
          const el = letters[Math.floor(Math.random() * letters.length)]
          el.classList.remove('hop')
          void el.offsetWidth
          el.classList.add('hop')
        }
      }),
    [],
  )

  return (
    <section
      ref={sectionRef}
      className={`hero hero--${vibe.id}`}
      style={
        {
          '--hero-bg': vibe.bg,
          '--hero-ink': vibe.ink,
          '--title-shadow': vibe.shadow,
          '--blob-a': vibe.blobA,
          '--blob-b': vibe.blobB,
        } as CSSProperties
      }
    >
      <div className="hero__bg" aria-hidden>
        <div className="hero__blob hero__blob--a" />
        <div className="hero__blob hero__blob--b" />
        <div className="hero__grid" />
      </div>

      {/* Layer 1: the giant title sits *behind* the 3D canvas, so instruments float in front of it */}
      <div className="hero__title-layer">
        <h1 ref={titleRef} className="hero__title" aria-label={EVENT.name}>
          {LETTERS.map((l, i) => (
            <span key={i} style={{ display: 'contents' }}>
              {i === 7 && <br className="hero__br" />}
              <span className="hero__letter" style={{ ['--i' as string]: i }} aria-hidden>
                {l}
              </span>
            </span>
          ))}
        </h1>
      </div>

      {/* Layer 2: the 3D instruments */}
      <div className="hero__canvas">
        <HeroScene onPop={onPop} />
      </div>

      {/* Layer 3: interface */}
      <div className="hero__ui">
        <div className="hero__top wrap">
          <span className="sticker sticker--tilt-l hero__kicker">
            <span className="hero__dot" /> {EVENT.blurb}
          </span>
          <span className="sticker hero__countdown mono" title="Time until doors open">
            {countdown.live ? 'LIVE NOW' : <>DOORS IN&nbsp;{countdown.text}</>}
          </span>
        </div>

        <div className="hero__center">
          <p className="hero__tagline">{EVENT.tagline}</p>
          <div className="hero__ctas">
            <Link href="/apply" className="btn btn--primary">
              Apply to make noise <span className="arrow">→</span>
            </Link>
            <button className="btn" onClick={() => audio.toggle()} onPointerEnter={audio.preload}>
              {playing ? '■ Stop the beat' : '▶ Drop the beat'}
            </button>
          </div>
          <div className="hero__facts">
            <span className="sticker sticker--tilt-r">📍 {EVENT.venue.name}</span>
            <span className="sticker">{EVENT.dateLabel}</span>
            <span className="sticker sticker--tilt-l">Free · 24 hrs</span>
          </div>
        </div>

        <div className="hero__bottom wrap">
          <p className="hero__hint mono">
            <span className="hero__mouse" aria-hidden /> Every instrument plays. Click around.
            <br />
            The record drops the beat.
          </p>
          <div className="hero__vibes" role="radiogroup" aria-label="Background vibe">
            <span className="hero__vibes-label mono">vibe</span>
            {VIBE_ORDER.map((id) => (
              <button
                key={id}
                role="radio"
                aria-checked={vibeId === id}
                className={`hero__vibe ${vibeId === id ? 'is-on' : ''}`}
                onClick={() => setVibe(id)}
                title={VIBES[id].label}
                style={{ ['--swatch' as string]: VIBES[id].bg }}
              >
                <span className="visually-hidden">{VIBES[id].label}</span>
              </button>
            ))}
            <span className="hero__vibe-name mono">{vibe.label}</span>
          </div>
        </div>
      </div>

      {pops.map((p) => (
        <span
          key={p.id}
          className="hero__pop"
          style={{ left: p.x, top: p.y, ['--pop' as string]: p.color } as CSSProperties}
        >
          {p.text}
        </span>
      ))}
    </section>
  )
}
