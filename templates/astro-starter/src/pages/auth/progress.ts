// POST /auth/progress {course, lesson, completed?, position_seconds?}: a
// lesson page saving the visitor's place. From this site's own pages only;
// sent to the api with the visitor's token, and the api's JSON comes back.
// 401 VISITOR_REQUIRED without the cookie.
//
// The page without its script posts the same fields as a form, with a
// `return` path: saved, it goes back to that path (303); without the cookie,
// to the sign-in door, which comes back there.
import type { APIRoute } from 'astro'
import { BackgoldApiError, type LessonProgressRequest } from '@backgold/content'
import { safeReturnPath } from '@backgold/astro/server'
import { jsonError, keepVisitorToken, notFound, signInHref, visitorSignIn, visitorToken } from '../../lib/visitor'

export const prerender = false

/** `Sec-Fetch-Site: same-origin` when the browser sends it, else an `Origin` equal to the request's own. */
function sameOrigin(request: Request): boolean {
  const site = request.headers.get('Sec-Fetch-Site')
  if (site !== null) return site === 'same-origin'
  return request.headers.get('Origin') === new URL(request.url).origin
}

const SLUG = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,199}$/

/** A form's fields with the values JSON would carry: `completed` a boolean, `position_seconds` a number. */
function formFields(raw: string): Record<string, unknown> {
  const fields: Record<string, unknown> = Object.fromEntries(new URLSearchParams(raw))
  if (fields.completed === 'true' || fields.completed === 'false') fields.completed = fields.completed === 'true'
  if (typeof fields.position_seconds === 'string' && /^\d+(\.\d+)?$/.test(fields.position_seconds)) fields.position_seconds = Number(fields.position_seconds)
  return fields
}

function jsonFields(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/** The body's course, lesson and what to save; null for anything else. */
function progressOf(fields: unknown): { course: string; lesson: string; body: LessonProgressRequest } | null {
  if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) return null
  const { course, lesson, completed, position_seconds } = fields as Record<string, unknown>
  if (typeof course !== 'string' || !SLUG.test(course) || typeof lesson !== 'string' || !SLUG.test(lesson)) return null
  const body: LessonProgressRequest = {}
  if (completed !== undefined) {
    if (typeof completed !== 'boolean') return null
    body.completed = completed
  }
  if (position_seconds !== undefined) {
    if (typeof position_seconds !== 'number' || !Number.isFinite(position_seconds) || position_seconds < 0) return null
    body.position_seconds = Math.floor(position_seconds)
  }
  if (body.completed === undefined && body.position_seconds === undefined) return null
  return { course, lesson, body }
}

/** On to a page with a GET, after a form's POST. */
const seeOther = (location: string) => new Response(null, { status: 303, headers: { Location: location, 'Cache-Control': 'no-store' } })

export const POST: APIRoute = async ({ locals, request, url, cookies }) => {
  const signIn = visitorSignIn(locals)
  if (!signIn) return notFound()
  if (!sameOrigin(request)) return jsonError(403, 'CROSS_ORIGIN', 'Progress is saved from this site’s own pages only.')
  const text = await request.text()
  const raw = text.length <= 2048 ? text : ''
  const form = /^application\/x-www-form-urlencoded\b/i.test(request.headers.get('Content-Type') ?? '') ? formFields(raw) : null
  const back = form ? safeReturnPath(typeof form.return === 'string' ? form.return : null) : null
  const token = visitorToken(cookies)
  if (token === null) return back === null ? jsonError(401, 'VISITOR_REQUIRED', 'Sign in to save your place.') : seeOther(signInHref(locals, back))
  const progress = progressOf(form ?? jsonFields(raw))
  if (!progress) return jsonError(400, 'BAD_PROGRESS', 'Send {course, lesson} with completed (true or false) or position_seconds (seconds, 0 or more).')
  try {
    const answer = await signIn.client.lessonProgress(progress.course, progress.lesson, progress.body, token, {
      onVisitorRenew: (fresh) => keepVisitorToken(cookies, url, fresh),
    })
    return back === null ? Response.json(answer, { headers: { 'Cache-Control': 'no-store' } }) : seeOther(back)
  } catch (error) {
    if (error instanceof BackgoldApiError) return jsonError(error.status, error.code, error.message)
    throw error
  }
}
