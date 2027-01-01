// The events' calendar files, and an event type's page.
//
// `/events.ics` is every upcoming event (up to 200) as one calendar file, and
// `/events/<slug>.ics` one event's. Each entry links to the event's page on
// this site, which on a convention site is the home page for the event the
// site is bound to. A slug the organization has no public event for answers
// null.
//
// `/events/<type>`, when no page or entry is published there, is the
// organization's own events page (src/components/EventTypePage.astro) with
// its first EventsList, the one with the tabs, holding that type's upcoming
// events, up to the list's own limit; its other sections are as they are on
// the events page. A type with no upcoming event, a type that does not exist,
// and every type of an organization whose events page has no EventsList,
// answer null. This reader is asked before the event's own page (event.ts),
// so while a type has an upcoming event its page wins over an event with the
// same slug.

import { BackgoldApiError, type BackgoldContent, type EventsListRow, type Section } from '@backgold/content'
import { drawnInstead, safeSrc } from '@backgold/astro/server'
import EventTypePage from '../../components/EventTypePage.astro'
import { SITE_PATHS, conventionOn } from '../convention'
import { EVENTS_CALENDAR_PATH, calendarEntry, calendarFile, eventPath, eventTypeKeyOf, eventTypePath, eventsPage, tabTypes, typedList, upcomingTypes } from '../events'
import type { RouteAnswer, RouteContext, RouteReader } from './index'

const EVENT_CALENDAR_PATH = /^\/events\/([A-Za-z0-9_-]{1,200})\.ics$/

/** The most events one read answers, and how many reads the whole calendar makes. */
const PAGE_MAX = 50
const CALENDAR_PAGES = 4

/** Null for an api with no such read (a 404); any other failed read throws. */
function absent(error: unknown): null {
  if (error instanceof BackgoldApiError && error.status === 404) return null
  throw error
}

const calendarResponse = (file: string, filename: string): Response =>
  new Response(file, {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${filename}"` },
  })

/** The slug of a list's row: the last part of its address on BackGold. */
function slugOf(row: EventsListRow): string | null {
  try {
    return row.url ? decodeURIComponent(new URL(row.url).pathname.split('/').filter(Boolean).at(-1) ?? '') || null : null
  } catch {
    return null
  }
}

/** The event's page on this site, in full. */
const pageUrl = (bg: RouteContext['bg'], slug: string): string => new URL(slug === bg.site.event?.slug ? SITE_PATHS.page : eventPath(slug), bg.siteUrl).toString()

async function wholeCalendar({ bg, siteName }: RouteContext): Promise<Response | null> {
  const entries: string[][] = []
  let cursor: string | undefined
  for (let page = 0; page < CALENDAR_PAGES; page++) {
    const read = await bg.client.events({ limit: PAGE_MAX, cursor }).catch(absent)
    if (!read) return null
    for (const row of read.events) {
      const slug = slugOf(row)
      if (slug) entries.push(calendarEntry(row, pageUrl(bg, slug)))
    }
    if (!read.next_cursor) break
    cursor = read.next_cursor
  }
  return calendarResponse(calendarFile(entries, `${siteName} events`), 'events.ics')
}

async function eventCalendar({ bg }: RouteContext, slug: string): Promise<Response | null> {
  const found = await bg.client.event(slug)
  if (!found) return null
  const entry = calendarEntry(found.event, pageUrl(bg, found.event.slug))
  return entry.length > 0 ? calendarResponse(calendarFile([entry]), `${slug}.ics`) : null
}

/** How many events a list holds: its own limit, within what one read answers. */
function limitOf(section: Section): number | undefined {
  const max = section.options?.max
  return typeof max === 'number' && max >= 1 ? Math.min(Math.floor(max), PAGE_MAX) : undefined
}

/** The list with the type's events in place of its own. */
async function narrowed(client: BackgoldContent, section: Section, type: string): Promise<Section> {
  const { events } = await client.events({ type, limit: limitOf(section) })
  return { ...section, data: { source: section.data?.source ?? 'events', items: events } }
}

async function typeAnswer({ bg, request, siteName }: RouteContext, key: string): Promise<RouteAnswer | null> {
  const types = await upcomingTypes(bg.client).catch(absent)
  const type = types?.find((t) => t.key === key)
  const own = type ? await eventsPage(bg.client) : null
  const list = typedList(own)
  if (!type || !own || !list) return null
  const typed = await narrowed(bg.client, list, type.key)
  const page = { ...own, sections: own.sections.map((section) => (section === list ? typed : section)) }
  await tabTypes(bg.client, request)
  // BackGold counts the view as one of the events page.
  drawnInstead({ kind: 'page', page })
  return {
    component: EventTypePage,
    props: { page, siteName },
    head: {
      title: `${type.label} · ${page.page.meta.title ?? page.page.title ?? siteName}`,
      description: page.page.meta.description ?? undefined,
      image: safeSrc(page.page.meta.image_url) ?? undefined,
      canonicalPath: eventTypePath(type.key),
    },
    page: { id: page.page.id, takes_donations: page.page.takes_donations },
    areas: page.areas,
    noStore: conventionOn(bg, page).draws,
  }
}

export const readEvents: RouteReader = async (ctx) => {
  if (ctx.resolved.kind !== 'not_found') return null
  if (ctx.pathname === EVENTS_CALENDAR_PATH) return wholeCalendar(ctx)
  const slug = EVENT_CALENDAR_PATH.exec(ctx.pathname)?.[1]
  if (slug) return eventCalendar(ctx, slug)
  const type = eventTypeKeyOf(ctx.pathname)
  return type ? typeAnswer(ctx, type) : null
}
