/**
 * The questions on the application form. The API route checks answers
 * against these same lists, so edit them here only.
 */
export const ROLES = ['Producer', 'Vocalist', 'Rapper', 'Songwriter', 'Instrumentalist', 'DJ', 'Engineer', 'Just curious']

export const GENRES = [
  'Indie & Folk',
  'Hip-hop & R&B',
  'Electronic & Dance',
  'Pop',
  'Rock & Alt',
  'Lo-fi & Chill',
  'Jazz & Soul',
  'Experimental',
]

export const LEVELS = ['Never made a song', 'Made a loop or two', 'Finished a few songs', 'Releasing music']

/** Most genres someone can pick. */
export const MAX_GENRES = 3

export type Application = {
  name: string
  email: string
  role: string
  genres: string[]
  level: number
  link: string
  note: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isEmail = (v: string) => EMAIL.test(v.trim())
export const isLink = (v: string) => !v.trim() || /^https?:\/\/\S+\.\S+/.test(v.trim()) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v.trim())

/** Checks an application from the outside world; returns a clean copy or why it's not valid. */
export function validate(input: unknown): { ok: true; app: Application } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Expected a JSON object.' }
  const o = input as Record<string, unknown>
  const str = (k: string, max: number) => (typeof o[k] === 'string' ? (o[k] as string).trim().slice(0, max) : '')
  const app: Application = {
    name: str('name', 80),
    email: str('email', 200),
    role: str('role', 40),
    genres: Array.isArray(o.genres) ? o.genres.filter((g): g is string => typeof g === 'string' && GENRES.includes(g)).slice(0, MAX_GENRES) : [],
    level: typeof o.level === 'number' && Number.isInteger(o.level) ? Math.max(0, Math.min(LEVELS.length - 1, o.level)) : 0,
    link: str('link', 300),
    note: str('note', 1500),
  }
  if (!app.name) return { ok: false, error: 'Missing name.' }
  if (!isEmail(app.email)) return { ok: false, error: 'That email doesn’t look right.' }
  if (!ROLES.includes(app.role)) return { ok: false, error: 'Pick a role.' }
  if (!isLink(app.link)) return { ok: false, error: 'That link doesn’t look right.' }
  return { ok: true, app }
}
