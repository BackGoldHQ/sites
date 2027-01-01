// The next board meeting on her Events page, for the latest meeting in the
// archive to point forward to (board U4, note 5): the soonest upcoming event
// that is a board meeting by the test her event page uses for its archive
// door (src/components/EventPage.astro: a Hearing, or a title that names a
// board meeting), read from `GET /events` (upcoming events only, soonest
// first). Her own events alone: the read leaves out the ones connected
// organizations share, whose board meetings are not this archive's. Null
// when there is none or the read fails: the page then draws its plain
// "Latest in the archive".
import type { BackgoldContent } from '@backgold/content'
import { eventPagePath } from '@backgold/template-kit/lib/events'

export interface NextMeeting {
  /** "Oct 22, 2026", in the event's own zone. */
  date: string
  /** The event's page on this site. */
  href: string
}

/** Whether an event is a board meeting: a Hearing, or a title naming a board meeting. */
const isBoardMeeting = (type: unknown, title: unknown): boolean =>
  (typeof type === 'string' && type.toLowerCase() === 'hearing') || (typeof title === 'string' && /\bboard meeting\b/i.test(title))

/** The day of an instant in `timeZone` (UTC when it is not one Intl knows), as "Oct 22, 2026"; null when it does not parse. */
function dayOf(value: string, timeZone: unknown): string | null {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
  try {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: typeof timeZone === 'string' && timeZone ? timeZone : 'UTC' }).format(date)
  } catch {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(date)
  }
}

export async function nextBoardMeeting(client: BackgoldContent): Promise<NextMeeting | null> {
  try {
    const { events } = await client.events({ limit: 50, sharedEvents: false })
    for (const row of events) {
      if (row.shared_by || !isBoardMeeting(row.type, row.title)) continue
      const href = eventPagePath(row.url)
      const date = dayOf(row.starts_at, row.timezone)
      if (href && date) return { date, href }
    }
    return null
  } catch {
    return null
  }
}
