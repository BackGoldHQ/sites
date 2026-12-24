// Visitors signing in on this site through BackGold's giving portal, to open
// the entries and lessons the organization keeps for people it knows, and to
// keep their place in a course. The portal runs the sign-in and hands it back
// to the site with a one-minute code; the site redeems the code and keeps the
// visitor's token in its own HttpOnly cookie, `bg_visitor`. @backgold/astro's
// middleware reads who that is on every page (`locals.backgold.visitor`) and
// what to pass to a read made for them (`locals.backgold.visitorReads`).
//
// Two sets of routes do this, and a page never names either: it asks
// `signInHref`, `signOutHref` and `progressPath` below.
//   On BackGold hosting (`locals.backgold.firstParty`), @backgold/astro's own
//   routes under /_backgold/, which redeem the code over BackGold's
//   connection, with no key.
//   On a Cloudflare account of your own, this project's /auth/ routes, which
//   redeem it with the Worker secret BACKGOLD_SECRET_KEY, the one the /preview
//   page reads too. Without that secret (BackGold hosting never has it), and
//   while the site is still being set up, every /auth/ route answers 404.

import type { AstroCookies } from 'astro'
import { createClient, VISITOR_COOKIE, VISITOR_PROGRESS_PATH, type BackgoldContent } from '@backgold/content'
import {
  VISITOR_TOKEN_DELETE_OPTIONS,
  portalOrigin,
  readVisitorToken,
  safeReturnPath,
  signInHref as hostedSignInHref,
  signOutHref as hostedSignOutHref,
  visitorTokenCookieOptions,
} from '@backgold/astro/server'
import { env } from 'cloudflare:workers'

const SECRET_KEY = /^bg_site_sk_[A-Za-z0-9]+$/
const DEFAULT_API_ORIGIN = 'https://api.backgold.com'

const trimmed = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/** The site's secret key when BACKGOLD_SECRET_KEY holds one; null otherwise. */
function secretKey(): string | null {
  const key = trimmed(env.BACKGOLD_SECRET_KEY)
  return SECRET_KEY.test(key) ? key : null
}

/** True when this site signs visitors in: configured, and on BackGold hosting or with a secret key. */
export function signInReady(locals: App.Locals): boolean {
  return locals.backgold.setup === null && (locals.backgold.firstParty || secretKey() !== null)
}

interface VisitorSignIn {
  /** A client on the secret key, built for this request: it redeems codes and saves progress, and stores nothing. */
  client: BackgoldContent
  /** The site's id, which the portal's door names. */
  siteId: string
  /** The site's public origin (SITE_URL), which the portal sends the visitor back to. */
  siteUrl: string
  /** The giving portal for the api the site reads. */
  portal: string
}

/** What the /auth/ routes work with; null without a secret key. */
export function visitorSignIn(locals: App.Locals): VisitorSignIn | null {
  const bg = locals.backgold
  const key = secretKey()
  if (bg.setup !== null || key === null) return null
  const apiOrigin = trimmed(env.BACKGOLD_API_ORIGIN) || DEFAULT_API_ORIGIN
  return { client: createClient({ key, apiOrigin }), siteId: bg.siteId, siteUrl: bg.siteUrl, portal: portalOrigin(apiOrigin) }
}

/** What a Sign in link points at: back to the path `to` afterwards, `title` (an entry, a lesson) named at the door. */
export function signInHref(locals: App.Locals, to: string, title?: string | null): string {
  if (locals.backgold.firstParty) return hostedSignInHref(to, title)
  const params = new URLSearchParams({ to: safeReturnPath(to) })
  if (title) params.set('title', title)
  return `/auth/sign-in?${params}`
}

/** What a Sign out link points at: on to the path `to` afterwards. */
export function signOutHref(locals: App.Locals, to: string): string {
  if (locals.backgold.firstParty) return hostedSignOutHref(to)
  return `/auth/sign-out?${new URLSearchParams({ to: safeReturnPath(to) })}`
}

/**
 * Where a lesson posts the visitor's place. Both routes take the same fields:
 * `course`, `lesson`, `completed` or `position_seconds`, as JSON or as a form
 * with a `return` path.
 */
export function progressPath(locals: App.Locals): string {
  return locals.backgold.firstParty ? VISITOR_PROGRESS_PATH : '/auth/progress'
}

/** The visitor's token from the cookie, when it holds one the api could read. */
export function visitorToken(cookies: AstroCookies): string | null {
  return readVisitorToken(cookies).token
}

export function keepVisitorToken(cookies: AstroCookies, url: URL, token: string): void {
  cookies.set(VISITOR_COOKIE, token, visitorTokenCookieOptions(url))
}

export function dropVisitorToken(cookies: AstroCookies): void {
  if (readVisitorToken(cookies).present) cookies.delete(VISITOR_COOKIE, VISITOR_TOKEN_DELETE_OPTIONS)
}

// ── Answers ──────────────────────────────────────────────────────────────────
// Every /auth/ answer is no-store: none is the same for two visitors.

export const redirect = (location: string, headers: Record<string, string> = {}) =>
  new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store', ...headers } })

export const notFound = () =>
  new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })

export const jsonError = (status: number, code: string, error: string) =>
  Response.json({ error, code }, { status, headers: { 'Cache-Control': 'no-store' } })
