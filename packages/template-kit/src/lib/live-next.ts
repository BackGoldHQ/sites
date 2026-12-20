// The next event with Live on, for the kit's /live while the stream is not
// live (routes/live.astro): on the night, the platform draws the event's live
// page at this site's `/live` (from two hours before the start); before that,
// the kit's own /live says which event that will be, when it starts, when
// doors open and who hosts, and links to its page on this site.
//
// It is read from the events list (`GET /events`, rows carrying `live_on`,
// `doors_at` and `host_name`; an older api's rows carry none, which is no
// event). An event is announced only while its start is still ahead of the
// request's clock, so a page drawn once it has started or ended never says
// it is coming. That depends on the clock, so a page that draws one is never
// stored (routes/live.astro answers it `no-store`).

import type { EventsListRow } from '@backgold/content'
import { doorsLabel, eventPagePath } from './events'
import { formatWhen, zoneName } from './format'

/** The next event with Live on, as /live draws it. */
export interface LiveNextEvent {
  title: string
  /** The start (an instant), for `<time datetime>`. */
  startsAt: string
  /** "Thursday, October 8, 2026 at 6:30 PM Central Time": the start on the event's own clock, its zone named once. */
  when: string
  /** "Doors open at 5:30 PM"; null when the event names no doors time. */
  doors: string | null
  /** Who hosts, as the organizer wrote it; null when the event names nobody. */
  host: string | null
  /** The event's page on this site (`/`, on a convention site bound to it). */
  href: string
  /** Whether the event still takes registrations: the link then says Register. */
  registering: boolean
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null)

/** The start on the event's own clock with its zone named ("… at 6:30 PM Central Time"), as the event's page writes it; null when it does not parse. */
function whenOf(startsAt: string, timeZone: string | null): string | null {
  const zone = zoneName(timeZone)
  const full = formatWhen(startsAt, timeZone, zone === null)
  if (!full) return null
  return zone && full.includes(' at ') ? `${full} ${zone}` : full
}

/**
 * The soonest of `rows` with Live on whose start is after `now` (ms), as /live
 * draws it; null when there is none (no row has Live on, every such event has
 * started, or the rows are an older api's, with no `live_on`). `boundSlug` is
 * a convention site's own event, whose page is the site's `/`.
 */
export function liveNextOf(rows: readonly EventsListRow[] | null | undefined, now: number, boundSlug: string | null): LiveNextEvent | null {
  let next: { row: EventsListRow; at: number } | null = null
  for (const row of rows ?? []) {
    if ((row as { live_on?: unknown }).live_on !== true) continue
    const at = Date.parse(row.starts_at)
    if (Number.isNaN(at) || at <= now) continue
    if (!next || at < next.at) next = { row, at }
  }
  if (!next) return null
  const { row } = next
  const path = eventPagePath(row.url)
  const when = whenOf(row.starts_at, row.timezone)
  const title = text(row.title)
  if (!path || !when || !title) return null
  const slug = path.slice(path.lastIndexOf('/') + 1)
  return {
    title,
    startsAt: row.starts_at,
    when,
    doors: doorsLabel(text((row as { doors_at?: unknown }).doors_at), row.timezone),
    host: text((row as { host_name?: unknown }).host_name),
    href: boundSlug !== null && slug === boundSlug ? '/' : path,
    registering: row.registration_closed !== true,
  }
}
