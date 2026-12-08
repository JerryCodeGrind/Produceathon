'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, CornerDownLeft, Download } from 'lucide-react'
import { EVENT } from '../data/event'
import { GENRES, LEVELS, MAX_GENRES, ROLES, isEmail, isLink, type Application } from '../data/apply'
import { PASS_COLORS, PASS_H, PASS_W, drawPassFront, type PassData } from '../apply/pass'
import { useWorld } from '../world/store'
import { audio } from '../audio'
import './Apply.css'

type StepId = 'name' | 'email' | 'role' | 'genres' | 'level' | 'link' | 'note'

const STEPS: { id: StepId; q: (a: Application) => string; hint: string; optional?: boolean }[] = [
  { id: 'name', q: () => 'First, what should we call you?', hint: 'Your name or your artist name.' },
  { id: 'email', q: (a) => `Where can we reach you, ${a.name.split(' ')[0]}?`, hint: 'Only for Produceathon news. No spam.' },
  { id: 'role', q: () => 'What do you mostly do?', hint: 'Pick the closest one. You can be more than one thing on the day.' },
  { id: 'genres', q: () => 'What kind of music do you make?', hint: `Pick up to ${MAX_GENRES}.` },
  { id: 'level', q: () => 'How much music have you made so far?', hint: 'Every answer is a good answer.' },
  { id: 'link', q: () => 'Got something we can listen to?', hint: 'SoundCloud, Spotify, Instagram, a voice memo… Optional.', optional: true },
  { id: 'note', q: () => 'Anything else we should know?', hint: 'Who you’re coming with, access needs, or just hi. Optional.', optional: true },
]

const EMPTY: Application = { name: '', email: '', role: '', genres: [], level: -1, link: '', note: '' }

const today = () => new Date().toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })

/** Draws the pass for a finished application and returns it as a PNG data URL. */
async function renderPass(a: Application) {
  await document.fonts?.ready
  const data: PassData = {
    name: a.name,
    role: a.role,
    genre: a.genres[0] ?? 'Everything',
    applied: today(),
    level: Math.max(0, a.level),
    color: PASS_COLORS[0],
  }
  const c = document.createElement('canvas')
  c.width = PASS_W
  c.height = PASS_H
  const ctx = c.getContext('2d')!
  ctx.beginPath()
  ctx.roundRect(0, 0, PASS_W, PASS_H, 48)
  ctx.clip()
  drawPassFront(ctx, data)
  return c.toDataURL('image/png')
}

/**
 * The application: one question at a time, nothing else on screen.
 * The turntable behind it moves its needle across the record as you go.
 */
export default function Apply() {
  const [started, setStarted] = useState(false)
  const [step, setStep] = useState(0)
  const [a, setA] = useState<Application>(EMPTY)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [pass, setPass] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const input = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const setProgress = useWorld((s) => s.setProgress)

  const current = STEPS[step]
  const last = step === STEPS.length - 1

  // the needle on the 3D record follows along
  useEffect(() => {
    if (done) setProgress(1, true)
    else setProgress(started ? (step + 0.5) / STEPS.length : 0)
  }, [started, step, done, setProgress])
  useEffect(() => () => setProgress(0), [setProgress])

  useEffect(() => {
    if (started && !done) input.current?.focus({ preventScroll: true })
  }, [started, step, done])

  // number keys pick answers on the multiple-choice questions
  const keys = useRef<(n: number) => void>(() => {})
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (e.metaKey || e.ctrlKey || e.altKey || target?.closest('input, textarea')) return
      const n = Number(e.key)
      if (e.key.length === 1 && n >= 1 && n <= 9) keys.current(n - 1)
      else if (e.key === 'Enter' && started && !done) {
        // Enter on an answer chip moves on rather than un-ticking it
        if (target?.closest('.apply__choices')) {
          e.preventDefault()
          next()
        } else if (!target?.closest('button, a')) next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const set = <K extends keyof Application>(k: K, v: Application[K]) => {
    setA((x) => ({ ...x, [k]: v }))
    setError('')
  }

  const problem = (): string => {
    switch (current.id) {
      case 'name':
        return a.name.trim() ? '' : 'We need something to put on your pass.'
      case 'email':
        return isEmail(a.email) ? '' : 'That email doesn’t look quite right.'
      case 'role':
        return a.role ? '' : 'Pick one to keep going.'
      case 'genres':
        return a.genres.length ? '' : 'Pick at least one.'
      case 'level':
        return a.level >= 0 ? '' : 'Pick one to keep going.'
      case 'link':
        return isLink(a.link) ? '' : 'That link doesn’t look right. Leave it empty to skip.'
      default:
        return ''
    }
  }

  const submit = async () => {
    setSending(true)
    setError('')
    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(a),
      })
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !json.ok) throw new Error(json.error || 'Something went wrong.')
      setPass(await renderPass(a))
      setDone(true)
      audio.play('chord', 0.8)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSending(false)
    }
  }

  const next = (e?: FormEvent) => {
    e?.preventDefault()
    if (sending) return
    const p = problem()
    if (p) {
      setError(p)
      return
    }
    if (last) void submit()
    else {
      setStep((s) => s + 1)
      audio.play('pluck', 0.35)
    }
  }

  const back = () => {
    setError('')
    if (step === 0) setStarted(false)
    else setStep((s) => s - 1)
  }

  // pick-one questions move on by themselves
  const choose = <K extends 'role' | 'level'>(k: K, v: Application[K]) => {
    set(k, v)
    window.setTimeout(() => setStep((s) => (STEPS[s].id === k ? s + 1 : s)), 260)
    audio.play('pluck', 0.35)
  }

  const toggleGenre = (g: string) => {
    const has = a.genres.includes(g)
    if (!has && a.genres.length >= MAX_GENRES) {
      setError(`Up to ${MAX_GENRES}. Unpick one first.`)
      return
    }
    set('genres', has ? a.genres.filter((x) => x !== g) : [...a.genres, g])
  }

  // in the note box, Enter makes a new line and Cmd/Ctrl+Enter sends
  const onNoteKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) next()
  }

  keys.current = (i: number) => {
    if (!started || done) return
    if (current.id === 'role' && ROLES[i]) choose('role', ROLES[i])
    if (current.id === 'level' && LEVELS[i]) choose('level', i)
    if (current.id === 'genres' && GENRES[i]) toggleGenre(GENRES[i])
  }

  const download = () => {
    if (!pass) return
    const link = document.createElement('a')
    link.href = pass
    link.download = `produceathon-pass-${a.name.trim().toLowerCase().replace(/\s+/g, '-') || 'me'}.png`
    link.click()
  }

  let field: ReactNode = null
  switch (current.id) {
    case 'name':
      field = <input ref={input} id="answer" className="apply__input" value={a.name} maxLength={80} autoComplete="name" placeholder="Type your answer" onChange={(e) => set('name', e.target.value)} />
      break
    case 'email':
      field = <input ref={input} id="answer" className="apply__input" type="email" inputMode="email" value={a.email} maxLength={200} autoComplete="email" placeholder="you@example.com" onChange={(e) => set('email', e.target.value)} />
      break
    case 'link':
      field = <input ref={input} id="answer" className="apply__input" type="url" inputMode="url" value={a.link} maxLength={300} placeholder="https://" onChange={(e) => set('link', e.target.value)} />
      break
    case 'note':
      field = <textarea ref={input} id="answer" className="apply__input apply__textarea" value={a.note} maxLength={1500} rows={4} placeholder="Type your answer" onChange={(e) => set('note', e.target.value)} onKeyDown={onNoteKey} />
      break
    case 'role':
      field = (
        <div className="apply__choices" role="radiogroup" aria-labelledby="question">
          {ROLES.map((r, i) => (
            <button key={r} type="button" role="radio" aria-checked={a.role === r} className={`apply__choice ${a.role === r ? 'is-on' : ''}`} onClick={() => choose('role', r)}>
              <span className="apply__key mono">{i + 1}</span>
              {r}
              {a.role === r && <Check size={16} aria-hidden />}
            </button>
          ))}
        </div>
      )
      break
    case 'genres':
      field = (
        <div className="apply__choices" role="group" aria-labelledby="question">
          {GENRES.map((g, i) => {
            const on = a.genres.includes(g)
            return (
              <button key={g} type="button" aria-pressed={on} className={`apply__choice ${on ? 'is-on' : ''}`} onClick={() => toggleGenre(g)}>
                <span className="apply__key mono">{i + 1}</span>
                {g}
                {on && <Check size={16} aria-hidden />}
              </button>
            )
          })}
        </div>
      )
      break
    case 'level':
      field = (
        <div className="apply__choices apply__choices--list" role="radiogroup" aria-labelledby="question">
          {LEVELS.map((l, i) => (
            <button key={l} type="button" role="radio" aria-checked={a.level === i} className={`apply__choice ${a.level === i ? 'is-on' : ''}`} onClick={() => choose('level', i)}>
              <span className="apply__key mono">{i + 1}</span>
              {l}
              {a.level === i && <Check size={16} aria-hidden />}
            </button>
          ))}
        </div>
      )
      break
  }

  return (
    <section className="apply stage" data-station="needle">
      <div className="wrap">
        <div className="stage__col apply__col">
          {!started ? (
            <div className="apply__screen" key="intro">
              <span className="eyebrow">Apply · {EVENT.dateLabel}</span>
              <h1 className="apply__title">
                Come make a <em>song.</em>
              </h1>
              <p className="apply__lede">
                Seven quick questions, about two minutes. {EVENT.name} is free, spots are limited, and every level is
                welcome.
              </p>
              <button className="btn btn--primary apply__start" onClick={() => setStarted(true)} onPointerEnter={audio.preload}>
                Start <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          ) : done ? (
            <div className="apply__screen" key="done">
              <span className="eyebrow">Sent</span>
              <h1 className="apply__title">
                You&apos;re on the <em>list.</em>
              </h1>
              <p className="apply__lede">
                Thanks, {a.name.split(' ')[0]}. We&apos;ll email <strong>{a.email}</strong> once spots are confirmed. Here&apos;s
                your pass for the group chat.
              </p>
              {pass && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="apply__pass" src={pass} alt={`Producer pass for ${a.name}`} width={PASS_W / 4} height={PASS_H / 4} />
              )}
              <div className="apply__row">
                <button className="btn btn--primary" onClick={download}>
                  <Download size={16} aria-hidden /> Download pass
                </button>
                <Link href="/" className="btn">
                  Back to the site
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="apply__top">
                <button type="button" className="apply__back" onClick={back}>
                  <ArrowLeft size={15} aria-hidden /> Back
                </button>
                <span className="apply__count mono">
                  {step + 1} / {STEPS.length}
                </span>
              </div>
              <div className="apply__bar" aria-hidden>
                <span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
              </div>

              <form className="apply__screen" key={current.id} onSubmit={next} noValidate>
                <label id="question" htmlFor="answer" className="apply__q">
                  {current.q(a)}
                </label>
                <p className="apply__hint">{current.hint}</p>
                <div className="apply__field">{field}</div>
                {error && (
                  <p className="apply__error" role="alert">
                    {error}
                  </p>
                )}
                <div className="apply__row">
                  <button type="submit" className="btn btn--primary" disabled={sending}>
                    {sending ? 'Sending…' : last ? 'Send application' : current.optional && !(a[current.id] as string).trim() ? 'Skip' : 'Continue'}
                    {!sending && <ArrowRight size={16} aria-hidden />}
                  </button>
                  <span className="apply__enter mono">
                    {current.id === 'note' ? 'or Ctrl + Enter' : current.id === 'role' || current.id === 'level' || current.id === 'genres' ? 'or press a number' : 'or press Enter'}
                    {current.id !== 'role' && current.id !== 'level' && current.id !== 'genres' && <CornerDownLeft size={13} aria-hidden />}
                  </span>
                </div>
              </form>
            </>
          )}
        </div>
        <div className="stage__art" aria-hidden />
      </div>
    </section>
  )
}
