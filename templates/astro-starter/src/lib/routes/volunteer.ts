// The volunteer pages, when the organization has published nothing of its own
// at the address.
//
// `/volunteer` is the shifts it is recruiting for, soonest first
// (src/components/volunteer/ShiftList.astro), 50 a page with `?cursor=`. With
// none it says so. The list names `cursor` as a query it reads
// (READS_QUERY_HEADER), so the stored first page never answers a later one,
// and a later page is never stored.
//
// `/volunteer/<slug>` is one shift's page
// (src/components/volunteer/ShiftPage.astro). A slug the feed does not hold
// answers null, as does every deeper address: a cancel link and a calendar
// file are BackGold's.
//
// Both read `GET /shifts` with the client's `raw`, which takes the signed-in
// visitor (`visitorReads`), so a shift kept for some people opens for them; a
// page drawn for a visitor is never stored. Neither page prints what moves
// without a publish (src/lib/shifts.ts).

import { BackgoldApiError, type Areas, type ShiftsResponse } from '@backgold/content'
import type { BackgoldReady } from '@backgold/astro/server'
import ShiftList from '../../components/volunteer/ShiftList.astro'
import ShiftPage from '../../components/volunteer/ShiftPage.astro'
import { VOLUNTEER_PATH, hasEnded, shiftPath } from '../shifts'
import type { RouteAnswer, RouteContext, RouteReader } from './index'

const LIST_PATH = /^\/volunteer\/?$/
/** `/volunteer/<slug>`, with the slugs the api gives shifts. */
const SHIFT_PATH = /^\/volunteer\/([A-Za-z0-9][A-Za-z0-9_-]{0,199})\/?$/

/** The most shifts the feed gives at once. */
const PAGE = 50
/** The most pages of the feed read to find one shift. */
const MOST_PAGES = 20

/** `read`, or null when the api answers it with one of `statuses`; any other failed read throws, so a page is never stored without it. */
async function unless<T>(statuses: number[], read: Promise<T>): Promise<T | null> {
  try {
    return await read
  } catch (error) {
    if (error instanceof BackgoldApiError && statuses.includes(error.status)) return null
    throw error
  }
}

/** One page of the feed; null from an api with no such read (404), and for a cursor it did not give (400). */
const readShifts = (bg: BackgoldReady, cursor: string | null): Promise<ShiftsResponse | null> =>
  unless(cursor ? [400, 404] : [404], bg.client.raw<ShiftsResponse>('/shifts', { limit: String(PAGE), ...(cursor ? { cursor } : {}) }, bg.visitorReads))

/** The areas of a page that holds events, which a volunteer page is. */
const readAreas = async (bg: BackgoldReady): Promise<Areas | null> => (await unless([404], bg.client.areas({ holds: ['event'] })))?.areas ?? null

async function listAnswer({ bg, url, siteName }: RouteContext): Promise<RouteAnswer | null> {
  const cursor = url.searchParams.get('cursor') || null
  const feed = await readShifts(bg, cursor)
  if (!feed) return null
  return {
    component: ShiftList,
    props: { shifts: feed.shifts.filter((shift) => !hasEnded(shift)), next: feed.next_cursor, cursor, siteName },
    head: { title: `Volunteer · ${siteName}`, description: `Volunteer shifts with ${siteName}.`, canonicalPath: VOLUNTEER_PATH },
    areas: await readAreas(bg),
    noStore: cursor !== null,
    readsQuery: 'cursor',
  }
}

async function shiftAnswer({ bg, siteName }: RouteContext, slug: string): Promise<RouteAnswer | null> {
  let cursor: string | null = null
  for (let page = 0; page < MOST_PAGES; page++) {
    const feed: ShiftsResponse | null = await readShifts(bg, cursor)
    const shift = feed?.shifts.find((row) => row.slug === slug)
    if (shift) {
      // The public event the shift belongs to, for its title.
      const event = shift.subject.kind === 'event' && shift.subject.slug ? ((await bg.client.event(shift.subject.slug))?.event ?? null) : null
      return {
        component: ShiftPage,
        props: { shift, event },
        head: { title: `${shift.title} · ${siteName}`, description: `A volunteer shift with ${siteName}.`, canonicalPath: shiftPath(shift.slug) },
        areas: await readAreas(bg),
      }
    }
    cursor = feed?.next_cursor ?? null
    if (!cursor) return null
  }
  return null
}

export const readVolunteer: RouteReader = async (ctx) => {
  if (ctx.resolved.kind !== 'not_found') return null
  if (LIST_PATH.test(ctx.pathname)) return listAnswer(ctx)
  const slug = SHIFT_PATH.exec(ctx.pathname)?.[1]
  return slug ? shiftAnswer(ctx, slug) : null
}
