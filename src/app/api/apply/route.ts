import { QUESTION, validate } from '../../../data/apply'

/**
 * Receives applications from /apply: { name, email, why }, where `why` is
 * the answer to the one question on the form.
 *
 * Set APPLY_WEBHOOK_URL to any endpoint that accepts a JSON POST (Zapier, Make,
 * n8n, a Google Apps Script web app, your own server…) and every application
 * is forwarded there. Without it, applications are only logged in development
 * and refused in production, so nothing is silently lost.
 */
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: 'Expected JSON.' }, { status: 400 })
  }

  const result = validate(body)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 })
  const application = { ...result.app, question: QUESTION, submittedAt: new Date().toISOString() }

  const hook = process.env.APPLY_WEBHOOK_URL
  if (hook) {
    try {
      const res = await fetch(hook, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(application),
        signal: AbortSignal.timeout(10_000),
      })
      if (!res.ok) throw new Error(`webhook answered ${res.status}`)
    } catch (err) {
      console.error('[apply] could not forward application:', err)
      return Response.json({ ok: false, error: 'We couldn’t save that just now. Please try again.' }, { status: 502 })
    }
    return Response.json({ ok: true })
  }

  if (process.env.NODE_ENV !== 'production') {
    console.info('[apply] APPLY_WEBHOOK_URL is not set, so this application was only logged:', application)
    return Response.json({ ok: true, dev: true })
  }
  return Response.json({ ok: false, error: 'Applications aren’t open yet.' }, { status: 503 })
}
