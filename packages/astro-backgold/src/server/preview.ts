// GET /preview — BackGold's "Preview on your site" link and the Developer
// page's test preview: `?bg_preview=<token>&path=<path>`. The page is the
// site's own (so a draft renders in its layout); it calls `loadPreview`.
// The draft is read by a client made for this request alone (its store is a
// fresh memory map, and the client never stores a preview read anyway):
//
//   first-party  the `BACKGOLD_API` binding is set: through it as the site
//                (`BACKGOLD_SITE_ID`, or in the dispatched form the request's
//                `X-BackGold-Site`), with no key. A dispatched request naming
//                no site answers `noSite()`.
//   key mode     no binding: with `BACKGOLD_SECRET_KEY`; without one, 503
//                PREVIEW_NOT_CONFIGURED in the Developer page's words.
//
// Every answer, draft or error, carries PREVIEW_HEADERS (private, no-store;
// noindex): a token that is not one (empty, `.`, `..`) or that BackGold
// refuses is a 400, a read that timed out a 504, and anything else that goes
// wrong reading the draft (the network, an api error) a 502 that names
// nothing internal.
//
// A `site` token (the whole site as it stands, `{ kind: 'site', site }`) is
// drawn by the middleware, not the page: it renders the link's `path` with
// the site's own routes in preview mode (server/site-preview.ts). The token
// is read once per request: the middleware's answer is held for the request
// (`readPreview`), and the page's `loadPreview` takes it from there.

import { BackgoldApiError, createClient, memoryCache, previewFromRequest } from '@backgold/content'
import type { EntryResponse, PageResponse, SiteResponse } from '@backgold/content'
import { DEFAULT_API_ORIGIN, firstPartyFetch, firstPartyOf, namesNoSite, text, workerEnv, type BackgoldEnv } from './env.js'
import { errorResponse, noSite } from './respond.js'
import { isApiTimeout, withTimeout } from './timeout.js'

/** The headers every preview answer carries. */
export const PREVIEW_HEADERS = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } as const

/** The Developer page's own sentence for a server without a secret key (site-developer-panel.gts). */
const NO_SECRET_KEY =
  'No secret keys yet. A server that renders previews or reads drafts needs one; a browser never does.'

export interface PreviewDeps {
  /** `BACKGOLD_SECRET_KEY`. */
  secretKey: string | undefined
  /** `BACKGOLD_API_ORIGIN`, already defaulted. */
  apiOrigin: string
  /** Default `globalThis.fetch`. */
  fetch?: typeof fetch
  /**
   * First-party mode: the site id and the `BACKGOLD_API` binding's fetch
   * (`firstPartyFetch`: it carries the site token when the Worker has one).
   * When given the draft is read through it, and `secretKey` and `fetch` are not used.
   */
  firstParty?: { siteId: string; fetch: typeof fetch }
  /** The integration's `sharedEvents`: the draft, and every read of a whole-site preview, asks for shared events. */
  sharedEvents?: boolean
}

export type PreviewResult =
  | {
      ok: true
      /** The draft page or entry the link names. */
      preview: PageResponse | EntryResponse
      path: string
      /**
       * The site as BackGold answers right now (`/site`, read fresh beside the
       * draft): its chrome, social links, legal line and content version. A
       * preview page sets it on its locals and hands the version to the
       * Worker's client (`setVersion`), so the frame draws the header and
       * footer as they were just saved rather than as the Worker's cache
       * last knew them (it checks the version once a minute).
       */
      site: SiteResponse
    }
  | { ok: false; response: Response }

/** What a preview link reads as: a page or entry draft (PreviewResult), or a `site` token's whole site. */
export type PreviewRead =
  | PreviewResult
  | {
      ok: true
      kind: 'site'
      /** The link's token, sent as X-BackGold-Preview on every read the preview makes. */
      token: string
      /** The site path to draw, with the link's other query names folded into its own query. */
      path: string
      /** `GET /site` read with the token: the site as it stands. */
      site: SiteResponse
    }

const fail = (status: number, code: string, error: string): PreviewResult => ({
  ok: false,
  response: errorResponse(status, code, error, PREVIEW_HEADERS),
})

/**
 * The draft a preview link names, or the response to send instead. Without
 * `firstParty` it is key mode: no secret key is the 503. A `site` token is
 * the middleware's to draw: here (a site whose middleware is not this
 * package's) it is a 400.
 */
export async function handlePreview(request: Request, deps: PreviewDeps): Promise<PreviewResult> {
  const read = await readPreview(request, deps)
  if (read.ok && 'kind' in read) return fail(400, 'BAD_PREVIEW_TOKEN', 'This preview link opens the whole site, which this site cannot draw.')
  return read
}

/** A client made for one preview read alone: a fresh memory store, nothing kept; with `preview`, every request carries it. */
export function previewClient(deps: PreviewDeps, preview?: string) {
  const cache = memoryCache({ max: 64 })
  const { apiOrigin, sharedEvents } = deps
  return deps.firstParty
    ? createClient({ firstParty: { siteId: deps.firstParty.siteId }, apiOrigin, cache, fetch: withTimeout(deps.firstParty.fetch), preview, sharedEvents })
    : createClient({ key: deps.secretKey, apiOrigin, cache, fetch: withTimeout(deps.fetch), preview, sharedEvents })
}

/** The address a site preview draws for a `path` that is not a site path: the site's 404. */
export const NOT_A_SITE_PATH = '/404'

/**
 * The site path a whole-site preview link's `path` names, untrusted: `/` when
 * it is absent or empty; itself when it is a site path (one leading `/`, no
 * `//`, no backslash, no encoded `/` or backslash, no `..` segment, no control
 * character or space, as written or as it decodes, and never the preview
 * route itself); else
 * NOT_A_SITE_PATH, so anything else draws the site's 404 inside the
 * preview. It is only ever drawn, never redirected to.
 */
export function sitePathOf(raw: string | null): string {
  if (raw === null || raw === '') return '/'
  // eslint-disable-next-line no-control-regex
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || /%(2f|5c)/i.test(raw) || /[\u0000-\u0020\u007f]/.test(raw)) return NOT_A_SITE_PATH
  const pathname = raw.split(/[?#]/, 1)[0]!
  // As it decodes, too: no backslash, no `//`, no control character, even percent-encoded.
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return NOT_A_SITE_PATH
  }
  // eslint-disable-next-line no-control-regex
  if (decoded.includes('\\') || decoded.includes('//') || /[\u0000-\u001f\u007f]/.test(decoded)) return NOT_A_SITE_PATH
  const unsafe = pathname.split('/').some((segment) => {
    try {
      const plain = decodeURIComponent(segment)
      return plain === '..' || plain === '.' || plain.includes('/') || plain.includes('\\')
    } catch {
      return true
    }
  })
  if (unsafe || pathname === '/preview' || pathname.startsWith('/preview/')) return NOT_A_SITE_PATH
  return raw.split('#', 1)[0]!
}

/** Every query name of the link but `bg_preview` and `path` (a GET form's fields, posted to /preview), added to the path's own query. */
function withLinkQuery(path: string, link: URL): string {
  const extra = [...link.searchParams].filter(([name]) => name !== 'bg_preview' && name !== 'path')
  if (extra.length === 0) return path
  const url = new URL(path, 'https://preview.invalid')
  for (const [name, value] of extra) url.searchParams.append(name, value)
  return `${url.pathname}${url.search}`
}

/** The draft or the whole site a preview link names, or the response to send instead (PreviewRead). */
export async function readPreview(request: Request, deps: PreviewDeps): Promise<PreviewRead> {
  const notConfigured = fail(503, 'PREVIEW_NOT_CONFIGURED', NO_SECRET_KEY)
  if (!deps.firstParty && !deps.secretKey) return notConfigured
  const asked = previewFromRequest(request.url)
  if (!asked) return fail(400, 'BAD_PREVIEW_TOKEN', 'This preview link has no bg_preview token.')
  // `.` and `..` would name a path outside /preview/; the client refuses them, and no token BackGold mints is one.
  if (asked.token === '.' || asked.token === '..') return fail(400, 'BAD_PREVIEW_TOKEN', 'This preview link is not valid or has expired.')

  let client
  try {
    client = previewClient(deps)
  } catch {
    return notConfigured
  }
  try {
    const [preview, site] = await Promise.all([client.preview(asked.token), client.site()])
    if (!preview) return fail(404, 'NOT_FOUND', 'This preview names a page this site no longer has.')
    if ('kind' in preview && preview.kind === 'site') {
      const link = new URL(request.url)
      return { ok: true, kind: 'site', token: asked.token, path: withLinkQuery(sitePathOf(link.searchParams.get('path')), link), site: preview.site }
    }
    return { ok: true, preview: preview as PageResponse | EntryResponse, path: asked.path, site }
  } catch (error) {
    if (error instanceof BackgoldApiError && error.code === 'BAD_PREVIEW_TOKEN') {
      return fail(400, 'BAD_PREVIEW_TOKEN', 'This preview link is not valid or has expired.')
    }
    // Only a key can be the wrong kind: a first-party read reads as a secret key does.
    if (!deps.firstParty && error instanceof BackgoldApiError && error.code === 'SECRET_KEY_REQUIRED') return notConfigured
    if (isApiTimeout(error)) return fail(504, 'PREVIEW_UNAVAILABLE', 'BackGold did not answer in time. Try the preview again.')
    return fail(502, 'PREVIEW_UNAVAILABLE', 'BackGold could not be reached for this preview. Try again.')
  }
}

/**
 * `handlePreview` with the Worker's own environment: in first-party mode the
 * `BACKGOLD_API` binding and the site (`BACKGOLD_SITE_ID`, or in the
 * dispatched form the request's `X-BackGold-Site`), else
 * `BACKGOLD_SECRET_KEY`; and `BACKGOLD_API_ORIGIN`. A dispatched request
 * that names no site answers `noSite()` with the preview headers, never the
 * key-mode 503. What a site's `/preview` page calls.
 */
export async function loadPreview(request: Request): Promise<PreviewResult> {
  const held = previewsRead.get(request)
  if (held) return held.ok && 'kind' in held ? fail(400, 'BAD_PREVIEW_TOKEN', 'This preview link opens the whole site, which this site cannot draw.') : held
  const env = await workerEnv()
  if (namesNoSite(env, request.headers)) {
    const response = noSite()
    for (const [name, value] of Object.entries(PREVIEW_HEADERS)) response.headers.set(name, value)
    return { ok: false, response }
  }
  const firstParty = firstPartyOf(env, request.headers)
  return handlePreview(request, {
    secretKey: text(env.BACKGOLD_SECRET_KEY),
    apiOrigin: text(env.BACKGOLD_API_ORIGIN) ?? DEFAULT_API_ORIGIN,
    ...(firstParty ? { firstParty: { siteId: firstParty.siteId, fetch: firstPartyFetch(firstParty) } } : {}),
  })
}

/** Each request's preview read, made once by the middleware (`readPreviewOnce`) and taken by the page's `loadPreview`. */
const previewsRead = new WeakMap<Request, PreviewRead>()

/** The deps the middleware reads a preview with, from the Worker's environment and the integration's options; null for a dispatched request that names no site. */
export function previewDepsOf(env: BackgoldEnv, headers: Headers, { sharedEvents }: Pick<PreviewDeps, 'sharedEvents'> = {}): PreviewDeps | null {
  if (namesNoSite(env, headers)) return null
  const firstParty = firstPartyOf(env, headers)
  return {
    secretKey: text(env.BACKGOLD_SECRET_KEY),
    apiOrigin: text(env.BACKGOLD_API_ORIGIN) ?? DEFAULT_API_ORIGIN,
    sharedEvents,
    ...(firstParty ? { firstParty: { siteId: firstParty.siteId, fetch: firstPartyFetch(firstParty) } } : {}),
  }
}

/** The middleware's read of a `/preview` request, held for the request so the page does not read it again. */
export async function readPreviewOnce(request: Request, deps: PreviewDeps): Promise<PreviewRead> {
  const read = await readPreview(request, deps)
  previewsRead.set(request, read)
  return read
}
