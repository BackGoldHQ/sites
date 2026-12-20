// The edge cache is the bake: a rendered GET is stored in the Workers Cache
// API under the site, the build, its content version, the variant slot and
// the path, so a version bump or a code deploy makes every older entry
// unreachable without a purge. The
// key is synthetic (https://backgold.cache/…) and never fetched.

/** The Workers Cache API surface used here; structural, so no Cloudflare types are needed. */
export interface EdgeCache {
  match(request: Request): Promise<Response | undefined>
  put(request: Request, response: Response): Promise<void>
}

import { CURSOR_PARAM, validCursor } from './cursor.js'
import { SEARCH_PARAM, validSearch } from './search.js'

const KEY_ORIGIN = 'https://backgold.cache'

/**
 * The named Cache API cache the pages live in. Not `caches.default`: a
 * Worker in a Workers for Platforms dispatch namespace (a template's shared
 * Worker, the dispatched form) runs untrusted, where `caches.default` is
 * disabled and every match misses, while a named cache is that Worker's own.
 * On a custom domain the two behave alike.
 */
export const EDGE_CACHE_NAME = 'backgold-pages'

/**
 * The edge cache (`caches.open(EDGE_CACHE_NAME)`), opened per request;
 * undefined where the runtime has no Cache API or refuses to open it, and
 * the page just renders.
 */
export async function openEdgeCache(): Promise<EdgeCache | undefined> {
  const storage = (globalThis as { caches?: { open?: (name: string) => Promise<EdgeCache> } }).caches
  if (typeof storage?.open !== 'function') return undefined
  return storage.open(EDGE_CACHE_NAME).catch(() => undefined)
}

/**
 * Query names that enter the key, each with the check its value must pass:
 * `cursor`, a list page past the first, when it is a cursor the api would
 * accept; `q`, a list's search term, when it is 2–80 characters after trim,
 * matching the api's own check. Every other name, and a value that fails its
 * check, never mints an entry, so `/?x=1` and `/` share one and so do
 * `/blog?cursor=junk` and `/blog`. A name added here must be one the
 * renderer reads, or visitors can fill the cache with copies.
 */
const CACHE_QUERY_ALLOWLIST: Readonly<Record<string, (value: string) => boolean>> = {
  [CURSOR_PARAM]: (value) => validCursor(value) !== null,
  [SEARCH_PARAM]: (value) => validSearch(value) !== null,
}

/** How long an entry may live at the edge; a version bump retires it sooner. */
const EDGE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60

/** Holds the render's own Cache-Control on a stored copy, restored on a hit. */
const BROWSER_CACHE_CONTROL = 'X-Backgold-Cache-Control'
/** `HIT` or `MISS` on every response the edge cache looked at. */
export const CACHE_STATUS_HEADER = 'X-Backgold-Cache'

/**
 * Set by a render whose page reads query names the key leaves out (the
 * template kit's Donate frame copies the page URL's donate keys into its
 * address): the names, comma-separated, a trailing `*` standing for every name
 * with that prefix. A stored copy that carries it is never served to a request
 * that carries one of those names, which renders instead; that render says
 * `no-store`, so it never takes the entry either.
 */
export const READS_QUERY_HEADER = 'X-Backgold-Reads-Query'

/** Whether the request's query carries a name the stored copy's READS_QUERY_HEADER lists. */
export function readsRequestQuery(stored: Response, url: URL): boolean {
  const listed = stored.headers.get(READS_QUERY_HEADER)
  if (!listed) return false
  const names = listed.split(',').map((name) => name.trim()).filter(Boolean)
  for (const [name, value] of url.searchParams) {
    if (!value) continue
    if (names.some((n) => (n.endsWith('*') ? name.startsWith(n.slice(0, -1)) : name === n))) return true
  }
  return false
}

/**
 * Set by a render whose page reads the guest's claimed pass (the template
 * kit's event page: its frame names the guest, `locals.backgold.eventReads`).
 * A stored copy that carries it is never served to a request that carries a
 * pass, which renders instead; that render says `private, no-store`, so it
 * never takes the entry either. Every other page answers a pass holder from
 * the cache as it answers anyone.
 */
export const READS_GUEST_PASS_HEADER = 'X-Backgold-Reads-Guest-Pass'

/** Whether the stored copy's page reads the guest pass (READS_GUEST_PASS_HEADER). */
export function readsGuestPass(stored: Response): boolean {
  return stored.headers.has(READS_GUEST_PASS_HEADER)
}

/** The site's preview page (a draft, BackGold's signed token in its query). */
export function isPreviewPath(pathname: string): boolean {
  return pathname === '/preview' || pathname.startsWith('/preview/')
}

/** Paths the edge cache never reads or writes. */
export function isUncachedPath(pathname: string, setupPath: string): boolean {
  return (
    isPreviewPath(pathname) ||
    pathname === '/api/backgold' ||
    pathname.startsWith('/api/backgold/') ||
    pathname === setupPath
  )
}

/**
 * Each allowlisted name's first value (the one the renderer reads) when it
 * passes its check, sorted by name; empty when none does.
 */
function normalizedQuery(url: URL): string {
  const kept: [string, string][] = []
  for (const name of Object.keys(CACHE_QUERY_ALLOWLIST).sort()) {
    const value = url.searchParams.get(name)
    if (value && CACHE_QUERY_ALLOWLIST[name]!(value)) kept.push([name, value])
  }
  return new URLSearchParams(kept).toString()
}

export interface CacheKeyInput {
  siteId: string
  /** The `astro build` that rendered it: a code deploy is a miss, as a content bump is. */
  buildId: string
  /**
   * The origin the render wrote into its canonical, og:url, sitemap and feeds
   * (`SITE_URL`, else the request's): a render for one Host is never served
   * to another.
   */
  siteUrl: string
  version: number
  variant: string
  url: URL
}

/** `https://backgold.cache/<site id>/<build id>/<version>/<variant>/<site origin>/<path>?<normalized query>`. */
export function cacheKey(input: CacheKeyInput): string {
  const path = input.url.pathname.replace(/^\/+/, '')
  const query = normalizedQuery(input.url)
  return `${KEY_ORIGIN}/${encodeURIComponent(input.siteId)}/${encodeURIComponent(input.buildId)}/${input.version}/${encodeURIComponent(input.variant)}/${encodeURIComponent(input.siteUrl)}/${path}?${query}`
}

/**
 * A stored copy as it goes back to a visitor: the render's Cache-Control
 * (none when it set none), and HIT. The Expires the Cache API writes from the
 * edge TTL (a week out) is the edge's, never the visitor's: it is dropped.
 */
export function fromCache(stored: Response): Response {
  const response = new Response(stored.body, stored)
  const original = response.headers.get(BROWSER_CACHE_CONTROL)
  response.headers.delete(BROWSER_CACHE_CONTROL)
  if (original) response.headers.set('Cache-Control', original)
  else response.headers.delete('Cache-Control')
  response.headers.delete('Expires')
  response.headers.set(CACHE_STATUS_HEADER, 'HIT')
  return response
}

/**
 * The entity tag of a page's body: 16 bytes of its SHA-256, so two renders
 * that differ by a byte never share a tag, whatever key they are stored
 * under (a copy evicted and drawn again later, another colo's render). Weak
 * (`W/`): a cache on the way that compresses the body keeps the tag's
 * meaning, the same page, and matchesTag compares weakly. Computed once, for
 * the render that is stored; a hit answers the tag its stored copy carries.
 */
export async function bodyTag(body: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', body))
  let hex = ''
  for (const byte of digest.subarray(0, 16)) hex += byte.toString(16).padStart(2, '0')
  return `W/"${hex}"`
}

/** Whether the request's If-None-Match names `tag` (weak comparison: a cache that compressed the body may have weakened it), or is `*`. */
export function matchesTag(request: Request, tag: string): boolean {
  const header = request.headers.get('If-None-Match')
  if (!header) return false
  const bare = (value: string) => value.trim().replace(/^W\//, '')
  return header.split(',').some((value) => value.trim() === '*' || bare(value) === bare(tag))
}

/** A 304 for `response`: its headers (the tag and Cache-Control among them) and no body. */
export function notModified(response: Response): Response {
  const headers = new Headers(response.headers)
  for (const name of ['Content-Length', 'Content-Encoding']) headers.delete(name)
  return new Response(null, { status: 304, headers })
}

/** The Cache-Control an HTML document leaves with when it is not `no-store`: asked again on every visit. */
const PAGE_CACHE_CONTROL = 'no-cache'

/**
 * An HTML answer as it leaves for a browser, whatever drew it: never an
 * Expires, and revalidated on every visit. `no-store` is kept as it is; any
 * other Cache-Control (none, or a `max-age` of the render's own) becomes
 * `no-cache`, `private, no-cache` when it said `private`. A republished page
 * then shows on the next visit, and a visit to an unchanged page is a 304
 * where the answer carries an ETag. Any other content type is left alone:
 * the hashed `/_astro/` files never reach the middleware (the asset layer
 * answers them, immutable), and a route's own CSS, JSON or font keeps its
 * caching.
 */
export function revalidating(response: Response): Response {
  if (!(response.headers.get('Content-Type') ?? '').toLowerCase().startsWith('text/html')) return response
  const cacheControl = (response.headers.get('Cache-Control') ?? '').toLowerCase()
  if (!response.headers.has('Expires') && /\bno-store\b/.test(cacheControl)) return response
  const copy = new Response(response.body, response)
  copy.headers.delete('Expires')
  if (!/\bno-store\b/.test(cacheControl)) copy.headers.set('Cache-Control', /\bprivate\b/.test(cacheControl) ? `private, ${PAGE_CACHE_CONTROL}` : PAGE_CACHE_CONTROL)
  return copy
}

/**
 * Whether a render may be stored: a 200 with no cookie of its own and no
 * Cache-Control that forbids sharing. `setsCookie` covers cookies Astro holds
 * aside until after the middleware (`Astro.cookies.set`).
 */
export function isStorable(response: Response, setsCookie: boolean): boolean {
  if (response.status !== 200 || setsCookie || response.headers.has('Set-Cookie')) return false
  if (response.headers.get('Vary')?.trim() === '*') return false
  const cacheControl = response.headers.get('Cache-Control')?.toLowerCase() ?? ''
  return !/\b(no-store|private|no-cache)\b/.test(cacheControl)
}

/** The copy to store: the edge TTL in Cache-Control, the render's own kept aside. */
export function toStore(response: Response): Response {
  const stored = new Response(response.body, response)
  const original = response.headers.get('Cache-Control')
  if (original) stored.headers.set(BROWSER_CACHE_CONTROL, original)
  stored.headers.set('Cache-Control', `public, max-age=${EDGE_MAX_AGE_SECONDS}`)
  stored.headers.delete(CACHE_STATUS_HEADER)
  return stored
}
