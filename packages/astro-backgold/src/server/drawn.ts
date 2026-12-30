// What a request drew: the BackGold page or entry the route resolved its own
// address to, named in a response header so BackGold's dispatch can count the
// view (and strip the header) without reading the HTML. The middleware runs
// the render inside an AsyncLocalStorage store; `resolveRoute` writes the
// first answer for the request's own path into it, since the page calls
// `resolveRoute` with the client and never hands over its locals. The header
// goes on the response before the edge cache stores it, so a hit carries the
// stored copy's.
//
// The same record says when the page is not one to store (`doNotStore`): the
// site's client is shared by every request of an isolate, so what one of its
// reads learns reaches the request that made it through this store.
//
// `node:async_hooks` is imported when the first request runs; where the
// runtime has none (a Worker with neither the `nodejs_compat` nor the
// `nodejs_als` flag) nothing is recorded: the page renders without the
// header, and is stored.

import type { AsyncLocalStorage } from 'node:async_hooks'
import type { Resolved } from './resolve.js'

export const DRAWN_PAGE_HEADER = 'X-BackGold-Page'
export const DRAWN_ENTRY_HEADER = 'X-BackGold-Entry'

export type Drawn = { page: string } | { entry: string } | null

export interface DrawnRecord {
  /** The request's path, as `resolveRoute` reads one. */
  pathname: string
  /** Undefined until `resolveRoute` resolves the request's own path; null when that drew no page or entry. */
  drawn?: Drawn
  /** What draws the site's modules, as the page's edge-cache key names it; null for a site that is sent none. */
  moduleVersion: string | null
  /** Set by `doNotStore`: the page is this answer's alone. */
  unkept?: boolean
}

let storage: AsyncLocalStorage<DrawnRecord> | null | undefined
let loading: Promise<AsyncLocalStorage<DrawnRecord> | null> | undefined

/** The store the render runs in; null where the runtime has no AsyncLocalStorage. */
function drawnStorage(): Promise<AsyncLocalStorage<DrawnRecord> | null> {
  if (storage !== undefined) return Promise.resolve(storage)
  loading ??= import('node:async_hooks').then(
    ({ AsyncLocalStorage }) => (storage = new AsyncLocalStorage<DrawnRecord>()),
    () => (storage = null),
  )
  return loading
}

/** `render()` run with `record` as the store `resolveRoute` writes into. */
export async function withDrawnRecord<T>(record: DrawnRecord, render: () => Promise<T>): Promise<T> {
  const store = await drawnStorage()
  return store ? store.run(record, render) : render()
}

/** What a resolution draws: a page's id, an entry's or a lesson's (a video entry) id, else null. */
function drawnOf(resolved: Resolved): Drawn {
  if (resolved.kind === 'page') return { page: resolved.page.page.id }
  if (resolved.kind === 'entry') return { entry: resolved.entry.id }
  if (resolved.kind === 'lesson') return { entry: resolved.lesson.lesson.id }
  return null
}

/**
 * Records `resolved` as what the request drew when `samePath` says it answers
 * the request's own path and nothing was recorded yet: a later call (a list's
 * first page read beside a later one, a section's list) never changes it.
 */
export function recordDrawn(resolved: Resolved, samePath: (requestPath: string) => boolean): void {
  const record = storage?.getStore()
  if (!record || record.drawn !== undefined || !samePath(record.pathname)) return
  record.drawn = drawnOf(resolved)
}

/**
 * Records `resolved` as what the request drew in place of a resolution of its
 * own path that drew nothing (the template kit's `/events/<type>`, the events
 * page drawn where the path resolved to `not_found`). A page or an entry
 * already recorded stays.
 */
export function drawnInstead(resolved: Resolved): void {
  const record = storage?.getStore()
  if (!record || record.drawn) return
  record.drawn = drawnOf(resolved)
}

/**
 * Records that the request drew no page or entry of its own after all: a
 * route that resolved its address to a page and then drew something else in
 * its place (the template kit's convention site, whose page made of
 * convention sections falls back to the holding page or a 404) answers with
 * neither header, as the address answers with no page there.
 */
export function drawnNothing(): void {
  const record = storage?.getStore()
  if (record) record.drawn = null
}

/**
 * Records that the page being drawn holds something good for this answer
 * alone, so it goes out `no-store` and never enters the edge cache. The
 * site's client calls it (`onNoStore`) for every read the api says not to
 * keep, a page or an area whose module did not render among them; a route
 * calls it when a read it could do without failed.
 */
export function doNotStore(): void {
  const record = storage?.getStore()
  if (record) record.unkept = true
}

/**
 * The site's client calls it (`onModuleVersion`) with the module version of
 * each answer the page reads. A page that read one of another version than its
 * key names (a read that crossed a BackGold deploy) is not one to store: its
 * entry would outlive the modules in it.
 */
export function drawnWithModules(moduleVersion: string | null): void {
  const record = storage?.getStore()
  if (record && record.moduleVersion !== moduleVersion) record.unkept = true
}

/** What `record` puts on the response: `no-store` for a page not to keep, and the header naming what a 200 HTML render drew. */
export function drawnHeaders(record: DrawnRecord, response: Response): Record<string, string> {
  const { drawn, unkept } = record
  const headers: Record<string, string> = unkept ? { 'Cache-Control': 'no-store' } : {}
  if (!drawn || response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('Content-Type') ?? '')) return headers
  headers['page' in drawn ? DRAWN_PAGE_HEADER : DRAWN_ENTRY_HEADER] = 'page' in drawn ? drawn.page : drawn.entry
  return headers
}
