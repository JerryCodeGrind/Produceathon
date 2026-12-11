/**
 * The application form: a name, an email and one question. The API route
 * checks answers with this same code, so edit the form here only.
 */
export const QUESTION = 'Why do you like music?'
export const QUESTION_NOTE = 'I’m just looking for something clever.'

/** Longest allowed answers. The question gets a tweet's worth: clever is usually short. */
export const LIMITS = { name: 80, email: 200, why: 280 }

export type Application = { name: string; email: string; why: string }
export type Problems = Partial<Record<keyof Application, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isEmail = (v: string) => EMAIL.test(v.trim())

/** What's wrong with an application, field by field (empty if nothing). */
export function problems(a: Application): Problems {
  const out: Problems = {}
  if (!a.name.trim()) out.name = 'Tell us your name.'
  if (!isEmail(a.email)) out.email = a.email.trim() ? 'That email doesn’t look right.' : 'We need an email to reach you.'
  if (!a.why.trim()) out.why = 'This is the only question. Give it a go.'
  else if (a.why.length > LIMITS.why) out.why = `Keep it under ${LIMITS.why} characters.`
  return out
}

/** Checks an application from the outside world; returns a clean copy or why it's not valid. */
export function validate(input: unknown): { ok: true; app: Application } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Expected a JSON object.' }
  const o = input as Record<string, unknown>
  const str = (k: keyof Application) => (typeof o[k] === 'string' ? (o[k] as string).trim() : '')
  const app: Application = { name: str('name').slice(0, LIMITS.name), email: str('email').slice(0, LIMITS.email), why: str('why') }
  const p = problems(app)
  const first = p.name ?? p.email ?? p.why
  return first ? { ok: false, error: first } : { ok: true, app }
}
