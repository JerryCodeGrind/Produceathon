'use client'

import { Suspense, lazy, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { EVENT } from '../data/event'
import { DAWS, LEVELS, PASS_COLORS, PASS_H, PASS_W, ROLES, drawPassFront, type PassData } from '../apply/pass'
import { audio } from '../audio'
import './Apply.css'

const Lanyard = lazy(() => import('../apply/Lanyard'))

const SWATCH_NAMES: Record<string, string> = {
  '#FF5A1F': 'Orange',
  '#141414': 'Black',
  '#F3F1EC': 'Bone',
  '#8C8F95': 'Steel',
  '#C9A47E': 'Oak',
}

const GENRES = ['Lo-fi', 'House', 'Trap', 'R&B', 'Pop', 'Hyperpop', 'Drill', 'Afrobeats', 'Jazz', 'Indie', 'Drum & bass', 'Ambient']

export default function Apply() {
  const [pass, setPass] = useState<PassData>({
    name: '',
    role: 'Producer',
    genre: 'Lo-fi',
    daw: 'FL Studio',
    level: 1,
    color: PASS_COLORS[0],
  })
  const set = <K extends keyof PassData>(k: K, v: PassData[K]) => setPass((p) => ({ ...p, [k]: v }))

  const download = () => {
    const c = document.createElement('canvas')
    c.width = PASS_W
    c.height = PASS_H
    const ctx = c.getContext('2d')!
    ctx.beginPath()
    ctx.roundRect(0, 0, PASS_W, PASS_H, 48)
    ctx.clip()
    drawPassFront(ctx, pass)
    const a = document.createElement('a')
    a.href = c.toDataURL('image/png')
    a.download = `produceathon-pass-${(pass.name || 'me').toLowerCase().replace(/\s+/g, '-')}.png`
    a.click()
    audio.play('zap', 0.6)
  }

  return (
    <div className="apply">
      <div className="apply__grid wrap">
        <div className="apply__stage">
          <Canvas camera={{ position: [0, 0, 13], fov: 25 }} dpr={[1, 2]} gl={{ alpha: true }}>
            <Suspense fallback={null}>
              <Lanyard pass={pass} />
            </Suspense>
          </Canvas>
          <p className="apply__drag mono">Grab the pass and fling it</p>
        </div>

        <div className="apply__panel">
          <span className="eyebrow">Apply · step 1 of 2</span>
          <h1 className="apply__title">
            Make your <em>pass.</em>
          </h1>
          <p className="apply__lede">
            Build your badge, save it for the group chat, then head to the real application. About three minutes.
          </p>

          <form className="apply__form" onSubmit={(e) => e.preventDefault()}>
            <label className="field">
              <span className="field__label mono">Name on the pass</span>
              <input
                value={pass.name}
                maxLength={24}
                placeholder="Your name or artist name"
                onChange={(e) => set('name', e.target.value)}
              />
            </label>

            <fieldset className="field">
              <legend className="field__label mono">I'm mostly a…</legend>
              <div className="pills">
                {ROLES.map((r) => (
                  <button
                    type="button"
                    key={r}
                    className={`pill ${pass.role === r ? 'is-on' : ''}`}
                    onClick={() => set('role', r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field-row">
              <label className="field">
                <span className="field__label mono">Main genre</span>
                <input list="genres" value={pass.genre} maxLength={18} onChange={(e) => set('genre', e.target.value)} />
                <datalist id="genres">
                  {GENRES.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                <span className="field__label mono">DAW of choice</span>
                <select value={pass.daw} onChange={(e) => set('daw', e.target.value)}>
                  {DAWS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span className="field__label mono">
                Experience · <b>{LEVELS[pass.level]}</b>
              </span>
              <input
                type="range"
                min={0}
                max={LEVELS.length - 1}
                value={pass.level}
                onChange={(e) => set('level', Number(e.target.value))}
                style={{ accentColor: 'var(--accent)' }}
              />
            </label>

            <fieldset className="field">
              <legend className="field__label mono">Pass colour</legend>
              <div className="swatches">
                {PASS_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={`swatch ${pass.color === c ? 'is-on' : ''}`}
                    style={{ background: c }}
                    onClick={() => set('color', c)}
                    aria-label={SWATCH_NAMES[c] ?? c}
                    title={SWATCH_NAMES[c]}
                  />
                ))}
              </div>
            </fieldset>

            <div className="apply__actions">
              <button type="button" className="btn" onClick={download}>
                Download pass
              </button>
              <a className="btn btn--primary" href={EVENT.applyUrl} target="_blank" rel="noreferrer">
                Continue to application <span className="arrow">→</span>
              </a>
            </div>
            <p className="apply__fine mono">
              The pass is just for fun. Nothing you type here is sent anywhere. {EVENT.name} is free; spots are limited.
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
