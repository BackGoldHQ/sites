// The events page's types, and an event as a calendar file.
//
// BackGold counts an organization's upcoming events by type (the client's
// `events()`, `types`). Each type with one has an address,
// `/events/<type>` (src/lib/routes/events.ts), and the events page's first
// EventsList links to them as tabs when there are two or more
// (src/components/EventTypeTabs.astro).
//
// A calendar file is iCalendar (RFC 5545): one VEVENT an event, its times in
// UTC, which a calendar app shows in its owner's zone.

import { BackgoldApiError, type BackgoldContent, type EventDetail, type EventsListRow, type EventsResponse, type PageResponse, type Section } from '@backgold/content'
import { doNotStore, resolveRoute } from '@backgold/astro/server'

/** The organization's events page, a page of its own in BackGold. */
export const EVENTS_PATH = '/events'
/** Every upcoming event as one calendar file. */
export const EVENTS_CALENDAR_PATH = `${EVENTS_PATH}.ics`

export type EventType = EventsResponse['types'][number]

/** A type's address. */
export const eventTypePath = (key: string): string => `${EVENTS_PATH}/${encodeURIComponent(key)}`

/** An event's page on this site. */
export const eventPath = (slug: string): string => `${EVENTS_PATH}/${encodeURIComponent(slug)}`

/** An event's calendar file on this site. */
export const eventCalendarPath = (slug: string): string => `${eventPath(slug)}.ics`

/** The type key `/events/<key>` names, or null for any other path. */
export const eventTypeKeyOf = (pathname: string): string | null => /^\/events\/([A-Za-z0-9_-]{1,200})\/?$/.exec(pathname)?.[1] ?? null

/** The organization's own page at `/events`; null when it publishes none. */
export async function eventsPage(client: BackgoldContent): Promise<PageResponse | null> {
  const resolved = await resolveRoute(client, EVENTS_PATH)
  return resolved.kind === 'page' ? resolved.page : null
}

/** The list the types belong to: the events page's first EventsList; null when it has none. */
export const typedList = (page: PageResponse | null): Section | null => page?.sections.find((section) => section.type === 'EventsList') ?? null

/** The types with an upcoming event, in BackGold's order. */
export async function upcomingTypes(client: BackgoldContent): Promise<EventType[]> {
  // Every page of the list counts every type: one row is enough.
  const { types } = await client.events({ limit: 1 })
  return types.filter((type) => type.upcoming > 0)
}

const tabReads = new WeakMap<Request, Promise<EventType[]>>()

/**
 * The types for a request's tabs, read once. Types that cannot be read are no
 * types, and the page is not stored: the list still draws, without its tabs.
 * A page's components run after its headers are sent, too late to say that, so
 * the events page's route asks for these first (`readTabs`, and
 * src/lib/routes/events.ts for a type's page).
 */
export function tabTypes(client: BackgoldContent, request: Request): Promise<EventType[]> {
  let read = tabReads.get(request)
  if (!read) {
    read = upcomingTypes(client).catch((error: unknown) => {
      // An api with no such read (a 404) has no types to wait for.
      if (!(error instanceof BackgoldApiError && error.status === 404)) doNotStore()
      return []
    })
    tabReads.set(request, read)
  }
  return read
}

const atEventsPage = (pathname: string): boolean => pathname.replace(/\/+$/, '') === EVENTS_PATH

/** For a page's route, before it draws: the types its tabs will show, when the page is the events page with a list for them. */
export async function readTabs(client: BackgoldContent, request: Request, page: PageResponse): Promise<void> {
  if (atEventsPage(page.page.url) && typedList(page)) await tabTypes(client, request)
}

/** What the events page's list shows beside its events. */
export interface EventTabs {
  /** The types to choose between; empty with fewer than two. */
  types: EventType[]
  /** The type being shown; null for all of them. */
  current: string | null
}

/**
 * The tabs for `section`, when it is the events page's `typedList` and `pathname` is that page or one of its types'; null for any other list.
 */
export async function eventTabs(client: BackgoldContent, request: Request, section: Section, pathname: string): Promise<EventTabs | null> {
  const current = eventTypeKeyOf(pathname)
  if (current === null && !atEventsPage(pathname)) return null
  if (typedList(await eventsPage(client))?.id !== section.id) return null
  const types = await tabTypes(client, request)
  return { types: types.length > 1 ? types : [], current }
}

// ── Calendar files ───────────────────────────────────────────────────────────

/** What a calendar entry says: an event's page has all of it, a list's row no venue or address. */
type CalendarEvent = Pick<EventsListRow, 'id' | 'title' | 'starts_at' | 'ends_at' | 'location'> & Partial<Pick<EventDetail, 'venue' | 'address'>>

/** An event without an end is an hour long. */
const HOUR_MS = 3_600_000

/** Text as an iCalendar value: backslashes, commas, semicolons and line breaks escaped, a tab as a space, and every other control character, which the format does not allow, dropped. */
const escaped = (value: string): string =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/([,;])/g, '\\$1')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/\t/g, ' ')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')

/** A moment as iCalendar writes UTC: `20261101T183000Z`. */
const utc = (date: Date): string => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')

function moment(value: string | null | undefined): Date | null {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

/** A line folded at 75 bytes, the most RFC 5545 allows, never inside a character. */
function folded(line: string): string {
  const encoder = new TextEncoder()
  let out = ''
  let bytes = 0
  for (const character of line) {
    const size = encoder.encode(character).length
    if (bytes + size > 75) {
      out += '\r\n '
      bytes = 1
    }
    out += character
    bytes += size
  }
  return out
}

/** One event's lines; none when its start is not a date. */
export function calendarEntry(event: CalendarEvent, pageUrl: string): string[] {
  const start = moment(event.starts_at)
  if (!start) return []
  const end = moment(event.ends_at) ?? new Date(start.getTime() + HOUR_MS)
  const place = [event.venue ?? event.location, event.venue ? event.address : null].filter(Boolean).join(', ')
  return [
    'BEGIN:VEVENT',
    `UID:${escaped(event.id)}@${new URL(pageUrl).host}`,
    `DTSTAMP:${utc(start)}`,
    `DTSTART:${utc(start)}`,
    `DTEND:${utc(end)}`,
    `SUMMARY:${escaped(event.title)}`,
    ...(place ? [`LOCATION:${escaped(place)}`] : []),
    `URL:${pageUrl}`,
    'END:VEVENT',
  ]
}

/** Entries as one file, which a calendar app names `name` when it is given. */
export function calendarFile(entries: string[][], name?: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BackGold//Starter//EN',
    ...(name ? [`X-WR-CALNAME:${escaped(name)}`] : []),
    ...entries.flat(),
    'END:VCALENDAR',
  ]
  return lines.map((line) => `${folded(line)}\r\n`).join('')
}
