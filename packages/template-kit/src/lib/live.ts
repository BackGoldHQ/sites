// Where a visitor's browser reads an event's live counts: the Content API's
// `GET /events/live?ids=`, which answers `{ events: [{ id, going, seats_left }] }`
// (and a volunteer shift's, `GET /shifts/live?ids=`, `{ shifts: [{ id,
// signed_up, waitlisted, state }] }`, and a store listing's price,
// availability and questions, `GET /products/live?ids=`, and a meeting type's
// open times, `GET /booking/live?types=`, the same way)
// outside the content version (`Cache-Control: public, max-age=30`). The page
// around the counts is cached under the content version, so the counts are
// never part of it: a few lines of script fetch them after the page loads.
//
// Which address the browser asks, by how the site reads BackGold:
//
// - First-party (`locals.backgold.firstParty`: `BACKGOLD_SITE_ID` with the
//   `BACKGOLD_API` binding, or BackGold's shared template Worker): the site's
//   host is the api's own, and the api answers `/api/content/v1/events/live`
//   there for that host's site with no key, so the browser asks that
//   same-origin path and sends no Authorization header.
// - With a site key: the browser sends the publishable key
//   (`BACKGOLD_SITE_KEY`, which only reads what the public site already
//   shows) to `<BACKGOLD_API_ORIGIN>/api/content/v1/events/live`, as any
//   partner's browser code may. Without a publishable key, or with an api
//   origin that is not an http(s) URL, there is nothing to ask and no counts
//   are drawn.
//
// A whole-site preview (`locals.backgold.preview`) asks nothing: its host may
// be the site's preview address, which answers no path of the api, and a
// preview shows the site as it stands, not its live counts.

import type { BackgoldLocals } from '@backgold/astro/server'
import { apiOrigin, trimmed, workerVars } from './env'

const PUBLISHABLE_KEY = /^bg_site_pk_[A-Za-z0-9]+$/
/** The live routes: an event's going and seats left, a volunteer shift's signed up and state, a store listing's price and availability, a meeting type's open times. */
const LIVE_PATHS = {
  events: '/api/content/v1/events/live',
  shifts: '/api/content/v1/shifts/live',
  products: '/api/content/v1/products/live',
  booking: '/api/content/v1/booking/live',
} as const

export interface LiveSource {
  /** The same-origin path (first-party), else `<api origin>/api/content/v1/events/live` (or `/shifts/live`, `/products/live`, `/booking/live`). */
  url: string
  /** The publishable key the browser sends; null first-party, where none is sent. */
  key: string | null
}

/** The live route for this site (see above), events', shifts', products' or booking's; null in a site preview, and when a key-mode site has nothing to ask with. */
export async function liveSource(bg: BackgoldLocals, feed: keyof typeof LIVE_PATHS = 'events'): Promise<LiveSource | null> {
  if (bg.setup !== null || bg.preview) return null
  const path = LIVE_PATHS[feed]
  if (bg.firstParty) return { url: path, key: null }
  const env = await workerVars()
  const key = trimmed(env.BACKGOLD_SITE_KEY)
  if (!PUBLISHABLE_KEY.test(key)) return null
  const origin = apiOrigin(env)
  return origin ? { url: `${origin}${path}`, key } : null
}

const emitted = new WeakSet<Request>()

/** True the first time it is asked during one render, so a page carries one copy of the live script. */
export function firstLiveScript(request: Request): boolean {
  if (emitted.has(request)) return false
  emitted.add(request)
  return true
}

const bookingEmitted = new WeakSet<Request>()

/** The same, for the script that draws a Booking section's open times. */
export function firstBookingScript(request: Request): boolean {
  if (bookingEmitted.has(request)) return false
  bookingEmitted.add(request)
  return true
}
