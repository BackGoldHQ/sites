// The request pipeline, in order: a dispatched request that names no site
// answers 404, then (a) setup check, a whole-site preview (a `site` token on
// /preview: the link's path drawn in preview mode, server/site-preview.ts), (b) the `bg_vid` visitor
// cookie, (c) the signed-in visitor (`bg_visitor`), (d) the site's
// redirects, (e) the edge cache, which a signed-in visitor's request never
// reads or writes, keyed on the organization's live stream too
// (server/live-stream.ts), whose copies carry an ETag a revisit is answered
// 304 by, and which never answers a guest's claimed pass (`bg_guest`) with
// the shared copy of a page that reads it (an event's page). Every HTML answer leaves revalidated on each visit (`no-cache`, or
// `no-store`), never with an Expires. Registered by the integration; `@backgold/astro/middleware`
// exports `onRequest` for a site that composes its own middleware with
// `sequence()`.

import './locals.js'
import type { MiddlewareHandler } from 'astro'
import options from 'virtual:backgold/options'
import { backgoldFor, type BackgoldContextLike, type BackgoldLocals } from './server/context.js'
import { drawnHeaders, withDrawnRecord, type DrawnRecord } from './server/drawn.js'
import { CACHE_STATUS_HEADER, bodyTag, cacheKey, fromCache, isPreviewPath, isStorable, isUncachedPath, matchesTag, notModified, openEdgeCache, readsGuestPass, readsRequestQuery, revalidating, toStore, type EdgeCache } from './server/edge-cache.js'
import { namesNoSite, waitUntilOf, workerEnv, type BackgoldEnv } from './server/env.js'
import { liveStreamOf, liveVariant } from './server/live-stream.js'
import { PREVIEW_HEADERS, previewClient, previewDepsOf, readPreviewOnce } from './server/preview.js'
import { keepInPreview, previewLocals } from './server/site-preview.js'
import { redirectFor } from './server/redirects.js'
import { errorResponse, noSite } from './server/respond.js'
import { SETUP_PATH } from './server/setup.js'
import { isVisitorRoute, resolveVisitor, type VisitorCookies } from './server/sign-in.js'
import { apiUnavailable, isApiTimeout } from './server/timeout.js'
import { VISITOR_COOKIE, VISITOR_COOKIE_OPTIONS, mintVisitorId, readVisitorToken } from './server/visitor.js'

/** The parts of Astro's middleware context the pipeline uses. */
export interface MiddlewareContextLike extends BackgoldContextLike {
  request: Request
  cookies: BackgoldContextLike['cookies'] &
    VisitorCookies & {
      set(key: string, value: string, options?: typeof VISITOR_COOKIE_OPTIONS): void
      /** The Set-Cookie values set so far by any middleware or the page (`AstroCookies.headers()`). */
      headers(): Iterable<string>
    }
}

export type MiddlewareNext = (rewrite?: string) => Promise<Response>

export interface MiddlewareDeps {
  env: BackgoldEnv
  /** The named edge cache (openEdgeCache); absent where the runtime has no Cache API (and in `astro dev`). */
  cache: EdgeCache | undefined
  /** This build's id (the integration's options module), part of every edge-cache key. */
  buildId: string
  waitUntil?: (promise: Promise<unknown>) => void
}

/** A path the setup page stands in for: everything but `/api/…` and files with an extension other than `.html`. */
function isHtmlPath(pathname: string): boolean {
  if (pathname === '/api' || pathname.startsWith('/api/')) return false
  const last = pathname.slice(pathname.lastIndexOf('/') + 1)
  return !last.includes('.') || last.endsWith('.html')
}

function withHeaders(response: Response, headers: Record<string, string>): Response {
  const copy = new Response(response.body, response)
  for (const [name, value] of Object.entries(headers)) copy.headers.set(name, value)
  return copy
}

/**
 * The pipeline, with a timed-out Content API read (the site's own, the
 * page's or a route's, before its response started) answered by a 504 that
 * no cache keeps. On the preview page every answer carries PREVIEW_HEADERS
 * and any error is a bounded 502; elsewhere any other error is the page's to
 * report. Every HTML answer leaves revalidating (edge-cache.ts): no Expires,
 * and `no-cache` unless it is `no-store`.
 */
export async function runMiddleware(context: MiddlewareContextLike, next: MiddlewareNext, deps: MiddlewareDeps): Promise<Response> {
  const preview = isPreviewPath(context.url.pathname)
  try {
    const response = await pipeline(context, preview || context.request.method !== 'GET' ? next : drawing(context.url.pathname, next), deps)
    return revalidating(preview ? withHeaders(response, PREVIEW_HEADERS) : response)
  } catch (error) {
    if (isApiTimeout(error)) return preview ? withHeaders(apiUnavailable(), PREVIEW_HEADERS) : apiUnavailable()
    if (preview) return errorResponse(502, 'PREVIEW_UNAVAILABLE', 'This preview could not be shown. Try again.', PREVIEW_HEADERS)
    throw error
  }
}

/** `next`, its render run where `resolveRoute` records what it drew, and that named on the response. */
function drawing(pathname: string, next: MiddlewareNext): MiddlewareNext {
  return async (...rewrite) => {
    const record: DrawnRecord = { pathname }
    const response = await withDrawnRecord(record, () => next(...rewrite))
    const headers = drawnHeaders(record, response)
    return Object.keys(headers).length > 0 ? withHeaders(response, headers) : response
  }
}

async function pipeline(context: MiddlewareContextLike, next: MiddlewareNext, deps: MiddlewareDeps): Promise<Response> {
  const { pathname } = context.url
  const method = context.request.method
  // A template's shared Worker with no site named: nothing to render, nothing to set up.
  if (namesNoSite(deps.env, context.request.headers)) return noSite()
  // A build asset the asset layer did not have: a plain 404, never a page of the site.
  if (pathname.startsWith('/_astro/')) return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
  const bg = await backgoldFor(deps.env, context)

  // (a) Setup: until the site key is set, the template's setup page answers every HTML path.
  if (bg.setup) {
    if (!isHtmlPath(pathname)) return next()
    const response = await (pathname === SETUP_PATH ? next() : next(SETUP_PATH))
    return withHeaders(response, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' })
  }
  if (pathname === SETUP_PATH) {
    return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }

  // A whole-site preview: read the link once (the page's loadPreview takes
  // the same answer, a page or entry draft or the error to send); a `site`
  // token draws its path here, with a client of its own, no visitor and
  // nothing stored.
  if (pathname === '/preview' && (method === 'GET' || method === 'HEAD')) {
    const previewDeps = previewDepsOf(deps.env, context.request.headers)
    const read = previewDeps ? await readPreviewOnce(context.request as Request, previewDeps) : null
    if (read && read.ok && 'kind' in read) {
      ;(context.locals as { backgold: BackgoldLocals }).backgold = previewLocals(bg, previewClient(previewDeps!, read.token), read.token, read.site)
      return keepInPreview(await next(read.path), read.token, bg.siteUrl)
    }
  }

  // (b) The visitor id: read now so the render can use it; a new one is sent after the cache step.
  const machineRoute = pathname === '/api/backgold' || pathname.startsWith('/api/backgold/')
  const mint = bg.visitorId === null && !machineRoute
  if (mint) bg.visitorId = mintVisitorId()
  const finish = (response: Response): Response => {
    if (mint) context.cookies.set(VISITOR_COOKIE, bg.visitorId!, VISITOR_COOKIE_OPTIONS)
    return response
  }

  const reads = method === 'GET' || method === 'HEAD'
  const visitorRoute = isVisitorRoute(pathname)
  const uncached = isUncachedPath(pathname, SETUP_PATH) || visitorRoute

  // (c) The signed-in visitor: who the token is, once, for the render. Their
  // pages are theirs alone, so whatever answers them is private.
  const signedIn = readVisitorToken(context.cookies).present
  if (signedIn && reads && !machineRoute && !visitorRoute) await resolveVisitor(bg, context.cookies, context.url)
  const own = signedIn
    ? (response: Response): Response => finish(withHeaders(response, { 'Cache-Control': 'private, no-store' }))
    : finish

  // (d) Redirects and 410s, before anything renders.
  if (reads && !uncached) {
    const redirect = redirectFor((await bg.client.redirects()).redirects, pathname)
    if (redirect) return own(redirect)
  }

  // (e) The edge cache. A page drawn while a stream is live or upcoming is
  // its own entry: the key's variant carries the stream (liveVariant), read
  // once for the request (liveStreamOf), so the page draws the same answer.
  if (method !== 'GET' || uncached || signedIn || !deps.cache) return own(await next())
  const variant = [bg.variant, liveVariant(await liveStreamOf(bg))].filter(Boolean).join('~')
  const key = new Request(cacheKey({ siteId: bg.siteId, buildId: deps.buildId, siteUrl: bg.siteUrl, version: bg.version, variant, url: context.url }))
  const hit = await deps.cache.match(key).catch(() => undefined)
  // A copy whose page reads a query name this request carries, or the guest
  // pass it carries (an event's page), is not this request's page.
  const passHolder = bg.eventReads !== undefined
  if (hit && !readsRequestQuery(hit, context.url) && !(passHolder && readsGuestPass(hit))) {
    const served = fromCache(hit)
    // A browser holding this copy (the tag stored with it, bodyTag) is told it still holds the page.
    const tag = served.headers.get('ETag')
    return finish(tag && matchesTag(context.request, tag) ? notModified(served) : served)
  }

  const response = await next()
  // Read before `finish` adds the visitor cookie, which is never stored.
  const setsCookie = [...context.cookies.headers()].length > 0
  if (isStorable(response, setsCookie)) {
    // The stored copy and this answer carry the tag of this body (read once,
    // here), so the next visit can be a 304, and only for the page it holds.
    const body = await response.arrayBuffer()
    const tag = await bodyTag(body)
    const tagged = withHeaders(new Response(body, response), { ETag: tag, [CACHE_STATUS_HEADER]: 'MISS' })
    const put = deps.cache.put(key, toStore(tagged.clone())).catch(() => undefined)
    if (deps.waitUntil) deps.waitUntil(put)
    else await put
    return finish(matchesTag(context.request, tag) ? notModified(tagged) : tagged)
  }
  return finish(withHeaders(response, { [CACHE_STATUS_HEADER]: 'MISS' }))
}

export const onRequest: MiddlewareHandler = async (context, next) => {
  // `astro dev` keeps no edge cache, so an edited component shows on the next reload.
  // Written as the one property `import.meta.env.DEV` so Vite replaces it with
  // a literal: any other reference to `import.meta.env` is inlined as the whole
  // object, which in an SSR build carries the build machine's environment.
  const cache = import.meta.env.DEV ? undefined : await openEdgeCache()
  return runMiddleware(context, next, { env: await workerEnv(), cache, buildId: options.buildId, waitUntil: waitUntilOf(context.locals) })
}
