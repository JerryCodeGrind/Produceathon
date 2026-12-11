'use client'

import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { EVENT } from '../data/event'
import { LIMITS, QUESTION, QUESTION_NOTE, problems, type Application, type Problems } from '../data/apply'
import './Apply.css'

const EMPTY: Application = { name: '', email: '', why: '' }
/** Remembers on this device that you applied, so coming back shows your status. */
const SAVED = 'produceathon:applied'
type Saved = { name: string; email: string; why: string; at: string }

const FACTS = [
  { k: 'When', v: EVENT.dateLabel },
  { k: 'Where', v: EVENT.venue.name },
  { k: 'Cost', v: 'Free' },
  { k: 'Takes', v: 'About a minute' },
]

function Field({
  id,
  label,
  note,
  error,
  children,
  aside,
}: {
  id: string
  label: ReactNode
  note?: ReactNode
  error?: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      {children}
      {(note || error || aside) && (
        <div className="field__foot">
          {error ? (
            <p className="field__error" id={`${id}-error`} role="alert">
              {error}
            </p>
          ) : (
            <p className="field__note" id={`${id}-note`}>
              {note}
            </p>
          )}
          {aside}
        </div>
      )}
    </div>
  )
}

/**
 * The application: a plain form like any hackathon portal, with one real
 * question. After sending, the page shows your application's status.
 */
export default function Apply() {
  const [a, setA] = useState<Application>(EMPTY)
  const [errors, setErrors] = useState<Problems>({})
  const [tried, setTried] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState('')
  const [sent, setSent] = useState<Saved | null>(null)
  const uid = useId()
  const ids = { name: `${uid}-name`, email: `${uid}-email`, why: `${uid}-why` }

  // already applied from this browser? show the status instead of a blank form
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED) ?? 'null') as Saved | null
      if (saved?.email) setSent(saved)
    } catch {
      // nothing saved, or storage is off
    }
  }, [])

  const set = (k: keyof Application, v: string) => {
    const next = { ...a, [k]: v }
    setA(next)
    // once someone has tried to send, errors clear as they're fixed
    if (tried) setErrors(problems(next))
    setFailed('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (sending) return
    setTried(true)
    const p = problems(a)
    setErrors(p)
    const bad = (Object.keys(ids) as (keyof Application)[]).find((k) => p[k])
    if (bad) {
      document.getElementById(ids[bad])?.focus()
      return
    }
    setSending(true)
    setFailed('')
    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(a),
      })
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !json.ok) throw new Error(json.error || 'Something went wrong. Please try again.')
      const saved: Saved = { ...a, at: new Date().toISOString() }
      try {
        localStorage.setItem(SAVED, JSON.stringify(saved))
      } catch {
        // fine: they just won't see their status next visit
      }
      setSent(saved)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const again = () => {
    try {
      localStorage.removeItem(SAVED)
    } catch {
      // ignore
    }
    setSent(null)
    setA(EMPTY)
    setErrors({})
    setTried(false)
  }

  const left = LIMITS.why - a.why.length

  return (
    <section className="apply" data-station="apply">
      <div className="wrap">
        <div className="apply__col">
          <header className="apply__head">
            <span className="eyebrow">Application · {EVENT.edition}</span>
            <h1 className="apply__title">
              Apply to <em>{EVENT.name}.</em>
            </h1>
            <dl className="apply__facts">
              {FACTS.map((f) => (
                <div key={f.k}>
                  <dt className="mono">{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </dl>
          </header>

          {sent ? (
            <div className="apply__panel apply__done" key="done">
              <p className="apply__status mono">
                <span aria-hidden /> Submitted{' '}
                {new Date(sent.at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}
              </p>
              <h2 className="apply__done-title">You’re in the pile, {sent.name.split(' ')[0]}.</h2>
              <p className="apply__done-text">
                We’ll email <strong>{sent.email}</strong> when decisions go out. Your answer:
              </p>
              <blockquote className="apply__answer">{sent.why}</blockquote>
              <div className="apply__actions">
                <Link href="/" className="btn btn--primary">
                  Back to the site <span className="arrow">→</span>
                </Link>
                <button type="button" className="apply__again" onClick={again}>
                  Not {sent.name.split(' ')[0]}? Start a new application
                </button>
              </div>
            </div>
          ) : (
            <form className="apply__panel" onSubmit={submit} noValidate key="form">
              <p className="apply__required">All fields are required.</p>
              <div className="apply__pair">
                <Field id={ids.name} label="Full name" error={errors.name}>
                  <input
                    id={ids.name}
                    className="field__input"
                    value={a.name}
                    maxLength={LIMITS.name}
                    autoComplete="name"
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? `${ids.name}-error` : undefined}
                    onChange={(e) => set('name', e.target.value)}
                  />
                </Field>
                <Field id={ids.email} label="Email" error={errors.email}>
                  <input
                    id={ids.email}
                    className="field__input"
                    type="email"
                    inputMode="email"
                    value={a.email}
                    maxLength={LIMITS.email}
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? `${ids.email}-error` : undefined}
                    onChange={(e) => set('email', e.target.value)}
                  />
                </Field>
              </div>

              <Field
                id={ids.why}
                label={
                  <>
                    {QUESTION}
                    <sup className="field__star" aria-hidden>
                      *
                    </sup>
                  </>
                }
                note={
                  <>
                    <span aria-hidden>*</span>
                    {QUESTION_NOTE}
                  </>
                }
                error={errors.why}
                aside={
                  <span className={`field__count mono ${left < 0 ? 'is-over' : left <= 20 ? 'is-near' : ''}`} aria-live="polite">
                    {a.why.length} / {LIMITS.why}
                  </span>
                }
              >
                <textarea
                  id={ids.why}
                  className="field__input field__input--area"
                  value={a.why}
                  rows={5}
                  aria-invalid={!!errors.why}
                  aria-describedby={errors.why ? `${ids.why}-error` : `${ids.why}-note`}
                  onChange={(e) => set('why', e.target.value)}
                />
              </Field>

              <div className="apply__send">
                <p className="apply__fine">We only use your email for {EVENT.name} news.</p>
                <button type="submit" className="btn btn--primary" disabled={sending}>
                  {sending ? 'Sending…' : 'Submit application'}
                  {!sending && <span className="arrow">→</span>}
                </button>
              </div>
              {failed && (
                <p className="apply__failed" role="alert">
                  {failed}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
