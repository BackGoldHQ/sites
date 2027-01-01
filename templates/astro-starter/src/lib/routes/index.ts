// The addresses that are no page, list, entry, author or term of the
// organization's: one reader per kind of page, asked in the order of
// `readers` by the catch-all (src/pages/[...path].astro). A reader looks at
// the address, reads what it needs from BackGold, and answers with:
//
// - a RouteAnswer: the component to draw inside the layout, its props, the
//   page's head, and the headers it needs;
// - a Response, sent as it is (a file, a redirect);
// - null, when the address is not its own or BackGold has nothing there. The
//   next reader is asked, and when every one answers null the page is the 404.
//
// To add a kind of page, write its reader in a file here and add it to
// `readers`. The catch-all needs no change.

import type { Areas } from '@backgold/content'
import type { BackgoldReady, MenuPage, Resolved } from '@backgold/astro/server'
import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { readBills } from './bills'
import { readConvention } from './convention'
import { readCourses } from './courses'
import { readEvent } from './event'
import { readEvents } from './events'
import { readLive } from './live'
import { readStore } from './store'
import { readVolunteer } from './volunteer'

/** What a reader is given about the request. */
export interface RouteContext {
  /** `Astro.locals.backgold` of a configured site: the client, the site, the visitor. */
  bg: BackgoldReady
  url: URL
  pathname: string
  request: Request
  /** What resolveRoute answered for the address: `not_found`, or a kind the catch-all does not draw. */
  resolved: Resolved
  siteName: string
  orgName: string
}

/** What a page gives the layout for its `<head>`. */
export interface RouteHead {
  title?: string
  description?: string
  image?: string
  canonicalPath: string
  noindex?: boolean
  jsonLd?: object[]
}

/** A page to draw. */
export interface RouteAnswer {
  /** Drawn inside the layout's `<main>` with `props`. */
  component: AstroComponentFactory
  props: Record<string, unknown>
  head: RouteHead
  /** The read's areas (Top banner, Above the footer); none when left out. */
  areas?: Areas | null
  /** The BackGold page the answer is drawn from, for the menus' Shows on rules; no page when left out. */
  page?: MenuPage | null
  /** 200 when left out. */
  status?: number
  /** Answers `Cache-Control: no-store`: the page is never stored. */
  noStore?: boolean
  /** The query names the page reads, comma separated (READS_QUERY_HEADER): a request carrying one is never answered by the stored copy. */
  readsQuery?: string
}

export type RouteReader = (ctx: RouteContext) => Promise<RouteAnswer | Response | null>

/** Every reader, in the order they are asked. */
export const readers: RouteReader[] = [
  readEvents,
  readStore,
  readVolunteer,
  readCourses,
  readLive,
  readConvention,
  readEvent,
  readBills,
]

/** The first answer a reader gives for the address, or null when none has one. */
export async function readRoute(ctx: RouteContext): Promise<RouteAnswer | Response | null> {
  for (const read of readers) {
    const answer = await read(ctx)
    if (answer !== null) return answer
  }
  return null
}
