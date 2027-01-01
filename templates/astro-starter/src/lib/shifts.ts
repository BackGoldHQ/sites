// The organization's volunteer shifts, as the volunteer pages
// (src/components/volunteer/) show them: when a shift is, who it is kept for,
// and where a visitor's browser reads what moves.
//
// How many have signed up, and whether a shift is full or closed, change
// without anything being published, while a page is stored until the next
// publish. So no page prints them: the browser reads them from BackGold when
// the page is opened (src/components/volunteer/ShiftLive.astro).

import type { ShiftsListRow } from '@backgold/content'
import type { BackgoldReady } from '@backgold/astro/server'
import { env } from 'cloudflare:workers'

export const VOLUNTEER_PATH = '/volunteer'

/** A shift's own page on this site. */
export const shiftPath = (slug: string): string => `${VOLUNTEER_PATH}/${encodeURIComponent(slug)}`

/** True once the shift's end has passed. */
export const hasEnded = (shift: ShiftsListRow): boolean => Date.parse(shift.ends_at) <= Date.now()

// ── When ─────────────────────────────────────────────────────────────────────

const DAY: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }
const CLOCK: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' }

/** The shift's zone when `Intl` knows it, else UTC. */
function zoneOf(shift: ShiftsListRow): string {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: shift.timezone })
    return shift.timezone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export interface ShiftTimes {
  /** "Thursday, October 8, 2026" */
  day: string
  /** "6:00 PM" */
  from: string
  /** "8:30 PM CDT", with the day before it when the shift ends on another one. */
  to: string
}

/** When a shift is, in its own zone; null when its times cannot be read. */
export function shiftTimes(shift: ShiftsListRow): ShiftTimes | null {
  const start = new Date(shift.starts_at)
  const end = new Date(shift.ends_at)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null
  const timeZone = zoneOf(shift)
  const write = (at: Date, fields: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...fields, timeZone }).format(at)
  const day = write(start, DAY)
  const endDay = write(end, DAY)
  // A clock time never breaks across two lines ("12:00", then "PM").
  const time = (at: Date, fields: Intl.DateTimeFormatOptions) => write(at, fields).replace(/\s/g, '\u00a0')
  const clock = time(end, { ...CLOCK, timeZoneName: 'short' })
  return { day, from: time(start, CLOCK), to: endDay === day ? clock : `${endDay}, ${clock}` }
}

// ── Who it is for ────────────────────────────────────────────────────────────
// A shift can be kept for some people only. BackGold decides who qualifies and
// sends `lock`, the reason this visitor does not, with the place and the notes
// left out.

type Lock = NonNullable<ShiftsListRow['lock']>

/** A locked shift's few words on the list. */
export function lockLabel(lock: Lock): string {
  if (lock.reason === 'members') return 'For members'
  if (lock.reason === 'signed_in') return 'Sign in to sign up'
  return lock.tag_label ? `For ${lock.tag_label}` : 'By invitation'
}

/** The sentence on a locked shift's page. */
export function lockSentence(lock: Lock): string {
  if (lock.reason === 'members') return `This shift is for members of ${lock.org_name}.`
  if (lock.reason === 'signed_in') return `This shift is for people signed in with ${lock.org_name}.`
  return lock.tag_label ? `This shift is for people ${lock.org_name} has tagged ${lock.tag_label}.` : `This shift is for people ${lock.org_name} has invited.`
}

// ── What moves ───────────────────────────────────────────────────────────────

const LIVE_PATH = '/api/content/v1/shifts/live'
const PUBLISHABLE_KEY = /^bg_site_pk_[A-Za-z0-9]+$/
const DEFAULT_API_ORIGIN = 'https://api.backgold.com'

const trimmed = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/**
 * Where a visitor's browser reads `GET /shifts/live`. On BackGold hosting it
 * is this site's own address, with no key. On a Cloudflare account of your
 * own it is BackGold's api with the publishable key, which only reads what
 * the public site shows; any other kind of key is never sent to a page, and
 * then there is nothing to read with (null). Null in a whole-site preview too.
 */
export function shiftsLive(bg: BackgoldReady): { url: string; key: string | null } | null {
  if (bg.preview) return null
  if (bg.firstParty) return { url: LIVE_PATH, key: null }
  const key = trimmed(env.BACKGOLD_SITE_KEY)
  if (!PUBLISHABLE_KEY.test(key)) return null
  return { url: `${(trimmed(env.BACKGOLD_API_ORIGIN) || DEFAULT_API_ORIGIN).replace(/\/+$/, '')}${LIVE_PATH}`, key }
}
