import { encodeEntryCursor } from '@backgold/contract/content-api'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runMiddleware, type MiddlewareDeps } from '../src/middleware.js'
import { backgoldFor } from '../src/server/context.js'
import { EDGE_CACHE_NAME, cacheKey, openEdgeCache } from '../src/server/edge-cache.js'
import { liveStreamOf, liveVariant } from '../src/server/live-stream.js'
import type { BackgoldReady } from '../src/server/context.js'
import type { BackgoldEnv } from '../src/server/env.js'
import { SETUP_PATH } from '../src/server/setup.js'
import { API_ORIGIN, OTHER_SITE_ID, PK, SITE_ID, SK, fakeApi, fakeCache, fakeContext, fakeKv, type FakeApi } from './fixtures.js'

let api: FakeApi

beforeEach(() => {
  api = fakeApi(184)
  vi.stubGlobal('fetch', api.fetch)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

/** A fresh KV binding per test, so each test gets its own isolate client. */
function deps(overrides: Partial<BackgoldEnv> = {}, cache = fakeCache()): MiddlewareDeps & { cache: ReturnType<typeof fakeCache> } {
  return { env: { BACKGOLD_SITE_KEY: PK, BACKGOLD_API_ORIGIN: API_ORIGIN, SITE_URL: 'https://pinevalleyliberty.org', BACKGOLD_CACHE: fakeKv(), ...overrides }, cache, buildId: 'b1' }
}

const html = (init: ResponseInit = {}) => vi.fn(async (_rewrite?: string) => new Response('<html>rendered</html>', { status: 200, headers: { 'Content-Type': 'text/html' }, ...init }))
/** A render of `body`. */
const bodied = (body: string) => vi.fn(async (_rewrite?: string) => new Response(body, { status: 200, headers: { 'Content-Type': 'text/html' } }))

describe('setup check', () => {
  it('rewrites every HTML path to the setup page while the site key is missing', async () => {
    for (const env of [{ BACKGOLD_SITE_KEY: undefined }, { BACKGOLD_SITE_KEY: 'not-a-key' }, { BACKGOLD_SITE_KEY: SK }]) {
      const ctx = fakeContext('/issues')
      const next = html()
      const d = deps(env)
      const res = await runMiddleware(ctx, next, d)
      expect(next).toHaveBeenCalledWith(SETUP_PATH)
      expect(res.headers.get('Cache-Control')).toBe('no-store')
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
      expect((ctx.locals as { backgold: { setup: unknown } }).backgold.setup).toEqual({ missing: ['BACKGOLD_SITE_KEY'] })
      expect(d.cache.stored.size).toBe(0)
      expect(ctx.setCookies).toEqual([])
    }
    expect(api.calls).toHaveLength(0)
  })

  it('names a malformed api origin too', async () => {
    const ctx = fakeContext('/')
    await runMiddleware(ctx, html(), deps({ BACKGOLD_API_ORIGIN: 'ftp://api.example' }))
    expect((ctx.locals as { backgold: { setup: unknown } }).backgold.setup).toEqual({ missing: ['BACKGOLD_API_ORIGIN'] })
  })

  it('leaves non-HTML paths alone', async () => {
    for (const path of ['/api/backgold/webhook', '/robots.txt', '/favicon.ico']) {
      const next = html()
      await runMiddleware(fakeContext(path), next, deps({ BACKGOLD_SITE_KEY: undefined }))
      expect(next).toHaveBeenCalledWith()
    }
  })

  it('answers 404 at the setup path once the key is set', async () => {
    const next = html()
    const res = await runMiddleware(fakeContext(SETUP_PATH), next, deps())
    expect(res.status).toBe(404)
    expect(next).not.toHaveBeenCalled()
  })

  it('fills locals.backgold from /site once configured', async () => {
    const ctx = fakeContext('/')
    await runMiddleware(ctx, html(), deps())
    const bg = (ctx.locals as { backgold: Record<string, unknown> }).backgold
    expect(bg).toMatchObject({ setup: null, version: 184, siteUrl: 'https://pinevalleyliberty.org', variant: '' })
    expect((bg.site as { id: string }).id).toBe('cd_8f2a')
    expect(bg.legal).toEqual({ disclaimer: expect.stringContaining('Paid for by'), required: true })
  })
})

describe('bg_vid', () => {
  it('mints a visitor id, hands it to the render and sets a one-year Lax Secure cookie readable by script', async () => {
    const ctx = fakeContext('/')
    await runMiddleware(ctx, html(), deps())
    const visitorId = (ctx.locals as { backgold: { visitorId: string } }).backgold.visitorId
    expect(visitorId).toMatch(/^[0-9a-f-]{36}$/)
    expect(ctx.setCookies).toEqual([
      { name: 'bg_vid', value: visitorId, options: { path: '/', maxAge: 31536000, sameSite: 'lax', secure: true, httpOnly: false } },
    ])
  })

  it('reuses a well-formed id and sets no cookie', async () => {
    const ctx = fakeContext('/', { cookies: { bg_vid: '6d1f3c1e-5b0a-4c55-9d1e-2b7f0f6c9a11' } })
    await runMiddleware(ctx, html(), deps())
    expect((ctx.locals as { backgold: { visitorId: string } }).backgold.visitorId).toBe('6d1f3c1e-5b0a-4c55-9d1e-2b7f0f6c9a11')
    expect(ctx.setCookies).toEqual([])
  })

  it('re-mints a malformed id', async () => {
    const ctx = fakeContext('/', { cookies: { bg_vid: '<script>' } })
    await runMiddleware(ctx, html(), deps())
    expect(ctx.setCookies).toHaveLength(1)
    expect(ctx.setCookies[0]!.value).not.toBe('<script>')
  })

  it('sets no cookie on the machine routes', async () => {
    const ctx = fakeContext('/api/backgold/webhook', { method: 'POST' })
    await runMiddleware(ctx, html(), deps())
    expect(ctx.setCookies).toEqual([])
  })
})

describe('redirects', () => {
  it('answers a rule with its status and destination, matching a trailing slash', async () => {
    for (const path of ['/old-issues', '/old-issues/']) {
      const next = html()
      const res = await runMiddleware(fakeContext(path), next, deps())
      expect(res.status).toBe(301)
      expect(res.headers.get('Location')).toBe('/issues')
      expect(next).not.toHaveBeenCalled()
    }
  })

  it('answers 410 for a rule with no destination', async () => {
    const res = await runMiddleware(fakeContext('/2022-slate'), html(), deps())
    expect(res.status).toBe(410)
  })

  it('still sends the visitor cookie with a redirect', async () => {
    const ctx = fakeContext('/old-issues')
    await runMiddleware(ctx, html(), deps())
    expect(ctx.setCookies.map((c) => c.name)).toEqual(['bg_vid'])
  })
})

describe('edge cache', () => {
  it('keys by site, build, version, an empty variant slot and the path, dropping unknown queries', () => {
    const key = cacheKey({ siteId: 'cd_8f2a', buildId: 'b1', siteUrl: 'https://pinevalleyliberty.org', version: 184, variant: '', url: new URL('https://pinevalleyliberty.org/blog/levy?utm_source=x&b=2') })
    expect(key).toBe('https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/blog/levy?')
    expect(cacheKey({ siteId: 'cd_8f2a', buildId: 'b1', siteUrl: 'https://pinevalleyliberty.org', version: 184, variant: '', url: new URL('https://pinevalleyliberty.org/blog/levy') })).toBe(key)
    expect(cacheKey({ siteId: 'cd_8f2a', buildId: 'b1', siteUrl: 'https://pinevalleyliberty.org', version: 184, variant: 'b', url: new URL('https://pinevalleyliberty.org/') })).toBe(
      'https://backgold.cache/cd_8f2a/b1/184/b/https%3A%2F%2Fpinevalleyliberty.org/?',
    )
  })

  it('keys by the origin the render names: per Host without SITE_URL, one entry with it', async () => {
    const hosts = ['https://pinevalleyliberty.org', 'https://attacker.example']
    const bare = deps({ SITE_URL: undefined })
    for (const origin of hosts) await runMiddleware(fakeContext('/endorsements', { origin }), html(), bare)
    expect([...bare.cache.stored.keys()]).toEqual([
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/endorsements?',
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fattacker.example/endorsements?',
    ])

    const pinned = deps()
    for (const origin of hosts) await runMiddleware(fakeContext('/endorsements', { origin }), html(), pinned)
    expect([...pinned.cache.stored.keys()]).toEqual(['https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/endorsements?'])
  })

  it('misses on a page the previous build stored, at the same content version', async () => {
    const cache = fakeCache()
    await runMiddleware(fakeContext('/'), html(), { ...deps({}, cache), buildId: 'a1b2c3d4e5f6' })
    const after = await runMiddleware(fakeContext('/'), html(), { ...deps({}, cache), buildId: '0f1e2d3c4b5a' })
    expect(after.headers.get('X-Backgold-Cache')).toBe('MISS')
    expect([...cache.stored.keys()]).toEqual(['https://backgold.cache/cd_8f2a/a1b2c3d4e5f6/184//https%3A%2F%2Fpinevalleyliberty.org/?', 'https://backgold.cache/cd_8f2a/0f1e2d3c4b5a/184//https%3A%2F%2Fpinevalleyliberty.org/?'])
  })

  it('stores a 200 render once and serves the copy on the next read', async () => {
    const d = deps()
    const first = await runMiddleware(fakeContext('/'), html(), d)
    expect(first.headers.get('X-Backgold-Cache')).toBe('MISS')
    expect(await first.text()).toBe('<html>rendered</html>')
    expect([...d.cache.stored.keys()]).toEqual(['https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/?'])

    const next = html()
    const second = await runMiddleware(fakeContext('/'), next, d)
    expect(next).not.toHaveBeenCalled()
    expect(second.headers.get('X-Backgold-Cache')).toBe('HIT')
    expect(await second.text()).toBe('<html>rendered</html>')
  })

  it('never mints an entry for an unknown query', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/?utm_source=a'), html(), d)
    await runMiddleware(fakeContext('/?cachebuster=1'), html(), d)
    expect([...d.cache.stored.keys()]).toEqual(['https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/?'])
  })

  it('keys a list page by its cursor, and only by a cursor the api would accept', async () => {
    const page2 = encodeEntryCursor({ publish_at: '2026-09-01T00:00:00.000Z', id: 'ci_e1' })
    const d = deps()
    for (const path of ['/podcast', `/podcast?cursor=${page2}`, `/podcast?utm_source=x&cursor=${page2}&cursor=junk`, '/podcast?utm_source=x', '/podcast?cursor=abc', `/podcast?cursor=${'x'.repeat(600)}`]) {
      await runMiddleware(fakeContext(path), html(), d)
    }
    expect([...d.cache.stored.keys()]).toEqual([
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/podcast?',
      `https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/podcast?cursor=${page2}`,
    ])
    const hit = await runMiddleware(fakeContext(`/podcast?cursor=${page2}&utm_source=y`), html(), d)
    expect(hit.headers.get('X-Backgold-Cache')).toBe('HIT')
  })

  it('keys a cursor’s page by the content version too', async () => {
    const page2 = encodeEntryCursor({ publish_at: '2026-09-01T00:00:00.000Z', id: 'ci_e1' })
    const at = (version: number) => cacheKey({ siteId: 'cd_8f2a', buildId: 'b1', siteUrl: 'https://pinevalleyliberty.org', version, variant: '', url: new URL(`https://pinevalleyliberty.org/blog?cursor=${page2}`) })
    expect(at(184)).toBe(`https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/blog?cursor=${page2}`)
    expect(at(185)).not.toBe(at(184))
  })

  it('keys a search by its term, and only by a term the api would accept', async () => {
    const d = deps()
    for (const path of ['/blog', '/blog?q=levy', '/blog?utm_source=x&q=levy&q=a', '/blog?utm_source=x', '/blog?q=a', `/blog?q=${'x'.repeat(81)}`]) {
      await runMiddleware(fakeContext(path), html(), d)
    }
    expect([...d.cache.stored.keys()]).toEqual([
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/blog?',
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/blog?q=levy',
    ])
    const hit = await runMiddleware(fakeContext('/blog?q=levy&utm_source=y'), html(), d)
    expect(hit.headers.get('X-Backgold-Cache')).toBe('HIT')
  })

  it('never serves a stored page that reads a query name to a request that carries it', async () => {
    const d = deps()
    const reads = { 'X-Backgold-Reads-Query': 'amount,place,utm_*' }
    await runMiddleware(fakeContext('/donate'), html({ headers: reads }), d)
    expect(d.cache.stored.size).toBe(1)

    for (const path of ['/donate?amount=25', '/donate?place=spring-mailer', '/donate?utm_id=fall']) {
      const next = html({ headers: { ...reads, 'Cache-Control': 'no-store' } })
      const res = await runMiddleware(fakeContext(path), next, d)
      expect(next).toHaveBeenCalled()
      expect(res.headers.get('X-Backgold-Cache')).toBe('MISS')
    }
    expect(d.cache.stored.size).toBe(1)

    for (const path of ['/donate', '/donate?amount=', '/donate?cachebuster=1']) {
      const res = await runMiddleware(fakeContext(path), html(), d)
      expect(res.headers.get('X-Backgold-Cache')).toBe('HIT')
    }
  })

  it('keeps serving a page that names no query it reads to any query', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/about'), html(), d)
    const res = await runMiddleware(fakeContext('/about?amount=25&utm_source=mailer'), html(), d)
    expect(res.headers.get('X-Backgold-Cache')).toBe('HIT')
  })

  it('keys two different search terms apart', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/blog?q=levy'), html(), d)
    await runMiddleware(fakeContext('/blog?q=tax'), html(), d)
    expect([...d.cache.stored.keys()]).toEqual([
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/blog?q=levy',
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/blog?q=tax',
    ])
  })

  it('combines cursor and search in one key, sorted by name', async () => {
    const page2 = encodeEntryCursor({ publish_at: '2026-09-01T00:00:00.000Z', id: 'ci_e1' })
    const key = cacheKey({
      siteId: 'cd_8f2a',
      buildId: 'b1',
      siteUrl: 'https://pinevalleyliberty.org',
      version: 184,
      variant: '',
      url: new URL(`https://pinevalleyliberty.org/blog?q=levy&cursor=${page2}`),
    })
    expect(key).toBe(`https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/blog?cursor=${page2}&q=levy`)
  })

  it('keeps a long Cache-Control for the edge alone, and a non-HTML render’s own for the visitor', async () => {
    const d = deps()
    const css = vi.fn(async () => new Response('a{}', { status: 200, headers: { 'Content-Type': 'text/css', 'Cache-Control': 'public, max-age=300' } }))
    await runMiddleware(fakeContext('/frame.css'), css, d)
    const stored = [...d.cache.stored.values()][0]!
    expect(stored.headers.get('Cache-Control')).toMatch(/^public, max-age=\d{6,}$/)
    const hit = await runMiddleware(fakeContext('/frame.css'), css, d)
    expect(hit.headers.get('X-Backgold-Cache')).toBe('HIT')
    expect(hit.headers.get('Cache-Control')).toBe('public, max-age=300')
    expect(hit.headers.has('X-Backgold-Cache-Control')).toBe(false)
  })

  it('never stores the visitor cookie, and still sends it on a hit', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/'), html(), d)
    const stored = [...d.cache.stored.values()][0]!
    expect(stored.headers.has('Set-Cookie')).toBe(false)
    const ctx = fakeContext('/')
    await runMiddleware(ctx, html(), d)
    expect(ctx.setCookies.map((c) => c.name)).toEqual(['bg_vid'])
  })

  it('never stores a response that sets a cookie of its own', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/'), html({ headers: { 'Set-Cookie': 'session=1' } }), d)
    const ctx = fakeContext('/pages', { cookies: { bg_vid: '6d1f3c1e-5b0a-4c55-9d1e-2b7f0f6c9a11' } })
    const next = vi.fn(async () => {
      ctx.cookies.set('cart', '1')
      return new Response('<html></html>', { status: 200 })
    })
    await runMiddleware(ctx, next, d)
    expect(d.cache.stored.size).toBe(0)
  })

  it('never stores a non-200 or a no-store render', async () => {
    const d = deps()
    for (const init of [{ status: 404 }, { status: 500 }, { status: 200, headers: { 'Cache-Control': 'no-store' } }, { status: 200, headers: { 'Cache-Control': 'private' } }]) {
      await runMiddleware(fakeContext('/missing'), html(init), d)
    }
    expect(d.cache.stored.size).toBe(0)
  })

  it('never reads or writes /preview, /api/backgold/* or the setup page', async () => {
    const d = deps()
    for (const path of ['/preview?bg_preview=tok_good', '/api/backgold/webhook', '/api/backgold/revalidate']) {
      const next = html()
      const res = await runMiddleware(fakeContext(path), next, d)
      expect(next).toHaveBeenCalled()
      expect(res.headers.has('X-Backgold-Cache')).toBe(false)
    }
    await runMiddleware(fakeContext('/'), html(), deps({ BACKGOLD_SITE_KEY: undefined }, d.cache))
    expect(d.cache.stored.size).toBe(0)
  })

  it('never caches a POST', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/', { method: 'POST' }), html(), d)
    expect(d.cache.stored.size).toBe(0)
  })

  it('a new content version misses the old entry', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/'), html(), d)
    // A webhook for 185: the api has moved on and the isolate's client is told.
    api.version = 185
    const bg = await backgoldFor(d.env, fakeContext('/'))
    await bg.client!.setVersion(185)
    const next = html()
    await runMiddleware(fakeContext('/'), next, d)
    expect(next).toHaveBeenCalled()
    expect([...d.cache.stored.keys()].sort()).toEqual(['https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/?', 'https://backgold.cache/cd_8f2a/b1/185//https%3A%2F%2Fpinevalleyliberty.org/?'])
  })

  it('just renders where there is no Cache API', async () => {
    const d = deps()
    const next = html()
    const res = await runMiddleware(fakeContext('/'), next, { ...d, cache: undefined })
    expect(next).toHaveBeenCalled()
    expect(res.status).toBe(200)
  })

  it('hands the store to waitUntil when the runtime has one', async () => {
    const d = deps()
    const pending: Array<Promise<unknown>> = []
    await runMiddleware(fakeContext('/'), html(), { ...d, waitUntil: (p) => pending.push(p) })
    expect(pending).toHaveLength(1)
    await Promise.all(pending)
    expect(d.cache.stored.size).toBe(1)
  })
})

describe('the live stream in the edge-cache key', () => {
  const STREAM = {
    status: 'live',
    video_id: 'J54IfAUoJdQ',
    url: 'https://www.youtube.com/watch?v=J54IfAUoJdQ',
    embed_url: 'https://www.youtube.com/embed/J54IfAUoJdQ',
    title: 'Live from the statehouse',
    thumbnail_url: null,
    scheduled_start_at: null,
    started_at: '2026-10-23T19:02:00Z',
    channel_title: 'Libertarian Academy',
  } as const
  const liveCalls = () => api.calls.filter((u) => u.pathname.endsWith('/live')).length

  it('stores a page drawn while a stream is live apart from the one drawn while nothing is, and goes back to it after', async () => {
    let now = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => now)
    const d = deps()
    api.live = { live: null }
    await runMiddleware(fakeContext('/'), html(), d)
    const off = `https://backgold.cache/cd_8f2a/b1/184//${encodeURIComponent('https://pinevalleyliberty.org')}/?`
    expect([...d.cache.stored.keys()]).toEqual([off])

    api.live = { live: STREAM }
    now += 61_000
    const live = await runMiddleware(fakeContext('/'), html(), d)
    expect(live.headers.get('X-Backgold-Cache')).toBe('MISS')
    const variant = liveVariant(STREAM)
    expect(variant).toMatch(/^live\.[0-9a-f]{8}$/)
    expect([...d.cache.stored.keys()]).toEqual([off, `https://backgold.cache/cd_8f2a/b1/184/${variant}/${encodeURIComponent('https://pinevalleyliberty.org')}/?`])

    api.live = { live: null }
    now += 61_000
    const back = await runMiddleware(fakeContext('/'), html(), d)
    expect(back.headers.get('X-Backgold-Cache')).toBe('HIT')
    vi.restoreAllMocks()
  })

  it('keys an upcoming stream, and each change to what a page draws from it, as its own entry', () => {
    const upcoming = { ...STREAM, status: 'upcoming' as const, started_at: null, scheduled_start_at: '2026-10-30T23:00:00Z' }
    expect(liveVariant(upcoming)).toMatch(/^upcoming\.[0-9a-f]{8}$/)
    expect(liveVariant({ ...upcoming, scheduled_start_at: '2026-10-31T23:00:00Z' })).not.toBe(liveVariant(upcoming))
    expect(liveVariant({ ...STREAM, title: 'Retitled' })).not.toBe(liveVariant(STREAM))
    expect(liveVariant(null)).toBe('')
  })

  it('reads GET /live once a request, shares that read with the render, and holds it a minute', async () => {
    const d = deps()
    api.live = { live: STREAM }
    const ctx = fakeContext('/about')
    let drawn: unknown
    await runMiddleware(ctx, vi.fn(async () => {
      drawn = await liveStreamOf((ctx.locals as { backgold: BackgoldReady }).backgold)
      return new Response('<html></html>', { status: 200 })
    }), d)
    expect(drawn).toEqual(STREAM)
    expect(liveCalls()).toBe(1)
    await runMiddleware(fakeContext('/issues'), html(), d)
    expect(liveCalls()).toBe(1)
  })

  it('keys as nothing live when the api has no GET /live, and never fails the page', async () => {
    const d = deps()
    const res = await runMiddleware(fakeContext('/'), html(), d)
    expect(res.status).toBe(200)
    expect([...d.cache.stored.keys()]).toEqual([`https://backgold.cache/cd_8f2a/b1/184//${encodeURIComponent('https://pinevalleyliberty.org')}/?`])
    expect(liveCalls()).toBe(1)
  })
})

describe('openEdgeCache', () => {
  it('opens the named cache, never caches.default', async () => {
    const named = fakeCache()
    const open = vi.fn(async () => named)
    vi.stubGlobal('caches', { default: fakeCache(), open })
    expect(await openEdgeCache()).toBe(named)
    expect(open).toHaveBeenCalledWith(EDGE_CACHE_NAME)
  })

  it('is undefined where there is no Cache API, or it will not open', async () => {
    vi.stubGlobal('caches', undefined)
    expect(await openEdgeCache()).toBeUndefined()
    vi.stubGlobal('caches', { open: async () => Promise.reject(new Error('no cache here')) })
    expect(await openEdgeCache()).toBeUndefined()
  })
})

describe('the preview page', () => {
  const PREVIEW = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

  it('carries the preview headers on every answer, the page’s own 404 included', async () => {
    for (const status of [200, 404, 500]) {
      const d = deps()
      const res = await runMiddleware(fakeContext('/preview?bg_preview=..'), html({ status }), d)
      expect(res.status).toBe(status)
      for (const [name, value] of Object.entries(PREVIEW)) expect(res.headers.get(name)).toBe(value)
      expect(d.cache.stored.size).toBe(0)
    }
  })

  it('answers a render that throws with a bounded 502 that names nothing internal', async () => {
    const next = vi.fn(async () => Promise.reject(new TypeError('A Content API path has no "." or ".." segment (got "/preview/..")')))
    const res = await runMiddleware(fakeContext('/preview?bg_preview=..'), next, deps())
    expect(res.status).toBe(502)
    for (const [name, value] of Object.entries(PREVIEW)) expect(res.headers.get(name)).toBe(value)
    expect(await res.text()).not.toContain('segment')
  })

  it('answers a timed-out read with the 504, preview headers on it', async () => {
    const next = vi.fn(async () => Promise.reject(new DOMException('timeout', 'TimeoutError')))
    const res = await runMiddleware(fakeContext('/preview?bg_preview=tok_good'), next, deps())
    expect(res.status).toBe(504)
    for (const [name, value] of Object.entries(PREVIEW)) expect(res.headers.get(name)).toBe(value)
  })

  it('leaves a thrown error on any other page to the page', async () => {
    await expect(runMiddleware(fakeContext('/issues'), vi.fn(async () => Promise.reject(new Error('boom'))), deps())).rejects.toThrow('boom')
  })
})

describe('the dispatched form (a template’s shared Worker)', () => {
  /** A template Worker in the namespace: the binding, no BACKGOLD_SITE_ID, no site key, no SITE_URL. */
  const dispatched = (cache = fakeCache()): MiddlewareDeps & { cache: ReturnType<typeof fakeCache> } => ({
    env: { BACKGOLD_API: { fetch: vi.fn(api.fetch) }, BACKGOLD_API_ORIGIN: API_ORIGIN, BACKGOLD_CACHE: fakeKv() },
    cache,
    buildId: 'b1',
  })
  const asSite = (siteId: string | undefined, path = '/', origin?: string) =>
    fakeContext(path, { ...(siteId === undefined ? {} : { headers: { 'X-BackGold-Site': siteId } }), ...(origin ? { origin } : {}) })

  it('answers a plain 404 "No site." to a request with no or a malformed X-BackGold-Site: no setup page, no render, no read', async () => {
    for (const siteId of [undefined, '', 'cd 8f2a', 'x'.repeat(65), '../cd_8f2a', 'cd_8f2a,cd_9b1c']) {
      for (const path of ['/', '/issues', SETUP_PATH, '/api/backgold/webhook', '/sitemap.xml']) {
        const d = dispatched()
        const ctx = asSite(siteId, path)
        const next = html()
        const res = await runMiddleware(ctx, next, d)
        expect(res.status).toBe(404)
        expect(res.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
        expect(res.headers.get('Cache-Control')).toBe('no-store')
        expect(await res.text()).toBe('No site.')
        expect(next).not.toHaveBeenCalled()
        expect(d.cache.stored.size).toBe(0)
        expect(ctx.setCookies).toEqual([])
        expect((ctx.locals as { backgold?: unknown }).backgold).toBeUndefined()
      }
    }
    expect(api.calls).toHaveLength(0)
  })

  it('renders the site the header names, keyed in the edge cache by that site and the request’s origin', async () => {
    const d = dispatched()
    const ctxA = asSite(SITE_ID, '/', 'https://pinevalleyliberty.org')
    const a = await runMiddleware(ctxA, html(), d)
    const ctxB = asSite(OTHER_SITE_ID, '/', 'https://westmark.example')
    const b = await runMiddleware(ctxB, html(), d)
    expect(a.headers.get('X-Backgold-Cache')).toBe('MISS')
    expect(b.headers.get('X-Backgold-Cache')).toBe('MISS')
    expect((ctxA.locals as { backgold: { siteId: string } }).backgold.siteId).toBe(SITE_ID)
    expect((ctxB.locals as { backgold: { siteId: string } }).backgold.siteId).toBe(OTHER_SITE_ID)
    expect([...d.cache.stored.keys()]).toEqual([
      'https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/?',
      'https://backgold.cache/cd_9b1c/b1/184//https%3A%2F%2Fwestmark.example/?',
    ])
    expect(api.headers.every((h) => !h.has('Authorization'))).toBe(true)
  })

  it('never serves one site’s stored page to another on the same host', async () => {
    const d = dispatched()
    await runMiddleware(asSite(SITE_ID, '/issues'), html(), d)
    const next = html()
    const other = await runMiddleware(asSite(OTHER_SITE_ID, '/issues'), next, d)
    expect(other.headers.get('X-Backgold-Cache')).toBe('MISS')
    expect(next).toHaveBeenCalled()
    expect(d.cache.stored.size).toBe(2)
    const again = await runMiddleware(asSite(SITE_ID, '/issues'), html(), d)
    expect(again.headers.get('X-Backgold-Cache')).toBe('HIT')
  })

  it('answers No site only in the dispatched form: a single-site first-party Worker and a key-mode site render without the header', async () => {
    const single = await runMiddleware(fakeContext('/'), html(), { ...dispatched(), env: { BACKGOLD_SITE_ID: SITE_ID, BACKGOLD_API: { fetch: api.fetch }, BACKGOLD_API_ORIGIN: API_ORIGIN } })
    expect(single.status).toBe(200)
    const key = await runMiddleware(fakeContext('/'), html(), deps())
    expect(key.status).toBe(200)
  })

  it('ignores a client-sent X-BackGold-Site on a key-mode site', async () => {
    const d = deps()
    const ctx = asSite(OTHER_SITE_ID)
    await runMiddleware(ctx, html(), d)
    expect((ctx.locals as { backgold: { siteId: string } }).backgold.siteId).toBe('cd_8f2a')
    expect([...d.cache.stored.keys()]).toEqual(['https://backgold.cache/cd_8f2a/b1/184//https%3A%2F%2Fpinevalleyliberty.org/?'])
    expect(api.headers.every((h) => !h.has('X-BackGold-Site'))).toBe(true)
  })
})

/**
 * The fake cache as Cloudflare's Cache API answers a match: the stored copy
 * with an Expires written from its edge TTL (a week out), an Age and a
 * Last-Modified, and no Cache-Control.
 */
function cloudflareCache(): ReturnType<typeof fakeCache> {
  const inner = fakeCache()
  return {
    ...inner,
    async match(request) {
      const held = await inner.match(request)
      if (!held) return undefined
      const headers = new Headers(held.headers)
      headers.delete('Cache-Control')
      headers.set('Expires', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toUTCString())
      headers.set('Age', '120')
      headers.set('Last-Modified', new Date(Date.now() - 120_000).toUTCString())
      return new Response(held.body, { status: held.status, headers })
    },
  }
}

/** Fails when an answer could be kept by a browser without asking again: a future Expires, or a max-age above zero. */
function expectRevalidated(res: Response): void {
  const expires = res.headers.get('Expires')
  if (expires !== null) expect(Date.parse(expires) <= Date.now()).toBe(true)
  const cacheControl = res.headers.get('Cache-Control') ?? ''
  expect(cacheControl).toMatch(/\b(no-cache|no-store)\b/)
  for (const [, seconds] of cacheControl.matchAll(/\b(?:s-)?max-age=(\d+)/g)) expect(Number(seconds)).toBe(0)
}

describe('an HTML answer as it leaves for a browser', () => {
  it('is never kept without asking again, whatever drew it: a miss, a hit, a 404, the render’s own max-age, signed in, the setup page, the preview', async () => {
    const d = deps({}, cloudflareCache())
    const answers = [
      await runMiddleware(fakeContext('/'), html(), d),
      await runMiddleware(fakeContext('/'), html(), d),
      await runMiddleware(fakeContext('/missing'), html({ status: 404 }), d),
      await runMiddleware(fakeContext('/live'), html({ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' } }), d),
      await runMiddleware(fakeContext('/live'), html(), d),
      await runMiddleware(fakeContext('/old'), html({ headers: { 'Content-Type': 'text/html', Expires: 'Thu, 01 Jan 2099 00:00:00 GMT' } }), d),
      await runMiddleware(fakeContext('/', { cookies: { bg_visitor: 'visitor.token.sig' } }), html(), d),
      await runMiddleware(fakeContext('/'), html(), deps({ BACKGOLD_SITE_KEY: undefined })),
      await runMiddleware(fakeContext('/preview?bg_preview=tok_good'), html(), d),
    ]
    expect(answers[1]!.headers.get('X-Backgold-Cache')).toBe('HIT')
    expect(answers[4]!.headers.get('X-Backgold-Cache')).toBe('HIT')
    for (const res of answers) expectRevalidated(res)
    expect(answers[0]!.headers.get('Cache-Control')).toBe('no-cache')
    expect(answers[1]!.headers.get('Cache-Control')).toBe('no-cache')
    expect(answers[1]!.headers.has('Expires')).toBe(false)
    expect(answers[4]!.headers.get('Cache-Control')).toBe('no-cache')
    expect(answers[5]!.headers.has('Expires')).toBe(false)
  })

  it('keeps private as private, and no-store as it is', async () => {
    const d = deps()
    const own = await runMiddleware(fakeContext('/account'), html({ headers: { 'Content-Type': 'text/html', 'Cache-Control': 'private, max-age=600' } }), d)
    expect(own.headers.get('Cache-Control')).toBe('private, no-cache')
    const never = await runMiddleware(fakeContext('/donate'), html({ headers: { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' } }), d)
    expect(never.headers.get('Cache-Control')).toBe('no-store')
  })

  it('tags a stored page by its body, the same on the miss and on every hit, and another body another tag', async () => {
    const d = deps({}, cloudflareCache())
    const miss = await runMiddleware(fakeContext('/'), html(), d)
    const tag = miss.headers.get('ETag')
    expect(tag).toMatch(/^W\/"[0-9a-f]{32}"$/)
    expect(await miss.text()).toBe('<html>rendered</html>')
    const hit = await runMiddleware(fakeContext('/'), html(), d)
    expect(hit.headers.get('ETag')).toBe(tag)
    const other = await runMiddleware(fakeContext('/about'), bodied('<html>about</html>'), d)
    expect(other.headers.get('ETag')).not.toBe(tag)
    const unstored = await runMiddleware(fakeContext('/donate'), html({ headers: { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' } }), d)
    expect(unstored.headers.has('ETag')).toBe(false)
  })

  it('answers a revisit that names the tag with a 304 and no body, from the stored copy without drawing, and a weakened or listed tag too', async () => {
    const d = deps({}, cloudflareCache())
    const tag = (await runMiddleware(fakeContext('/'), html(), d)).headers.get('ETag')!
    for (const named of [tag, tag.replace(/^W\//, ''), `"other", ${tag}`]) {
      const next = html()
      const res = await runMiddleware(fakeContext('/', { headers: { 'If-None-Match': named } }), next, d)
      expect(next).not.toHaveBeenCalled()
      expect(res.status).toBe(304)
      expect(await res.text()).toBe('')
      expect(res.headers.get('ETag')).toBe(tag)
      expectRevalidated(res)
    }
    const stale = await runMiddleware(fakeContext('/', { headers: { 'If-None-Match': 'W/"0000"' } }), html(), d)
    expect(stale.status).toBe(200)
    expect(await stale.text()).toBe('<html>rendered</html>')
  })

  it('answers 304 on a miss that renders the page the browser already holds', async () => {
    const first = deps()
    const tag = (await runMiddleware(fakeContext('/'), html(), first)).headers.get('ETag')!
    const empty = deps()
    const res = await runMiddleware(fakeContext('/', { headers: { 'If-None-Match': tag } }), html(), empty)
    expect(res.status).toBe(304)
    expect(empty.cache.stored.size).toBe(1)
  })

  it('answers 200 on a miss whose render differs from the page the browser holds under the same key (an evicted copy drawn again later)', async () => {
    const monday = deps()
    const tag = (await runMiddleware(fakeContext('/events'), bodied('<html>three events</html>'), monday)).headers.get('ETag')!
    // The same build, content version and address, drawn again once an event has passed.
    const wednesday = deps()
    const res = await runMiddleware(fakeContext('/events', { headers: { 'If-None-Match': tag } }), bodied('<html>two events</html>'), wednesday)
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('<html>two events</html>')
    const fresh = res.headers.get('ETag')!
    expect(fresh).not.toBe(tag)
    // The new copy is stored with its own tag: a hit answers 304 for it and 200 for Monday's.
    const own = await runMiddleware(fakeContext('/events', { headers: { 'If-None-Match': fresh } }), html(), wednesday)
    expect(own.status).toBe(304)
    expect(own.headers.get('ETag')).toBe(fresh)
    const old = await runMiddleware(fakeContext('/events', { headers: { 'If-None-Match': tag } }), html(), wednesday)
    expect(old.status).toBe(200)
    expect(old.headers.get('X-Backgold-Cache')).toBe('HIT')
    expect(await old.text()).toBe('<html>two events</html>')
  })

  it('stores the tag with the copy: a hit answers it without reading the body again', async () => {
    const d = deps()
    const tag = (await runMiddleware(fakeContext('/'), html(), d)).headers.get('ETag')!
    const stored = [...d.cache.stored.values()][0]!
    expect(stored.headers.get('ETag')).toBe(tag)
  })

  it('tags no page that is never stored: a door token’s or any private, no-store render', async () => {
    const d = deps()
    for (const cacheControl of ['private, no-store', 'no-store', 'private']) {
      const res = await runMiddleware(fakeContext('/events/fall-rally?door=tok_walkin'), html({ headers: { 'Content-Type': 'text/html', 'Cache-Control': cacheControl } }), d)
      expect(res.status).toBe(200)
      expect(res.headers.has('ETag')).toBe(false)
    }
    expect(d.cache.stored.size).toBe(0)
  })
})

describe('a guest’s claimed pass (bg_guest)', () => {
  const PASS = 'eyJvIjoib3JnXzEiLCJlIjoiZXZfMSJ9.0a1b2c3d'
  /** A single-site first-party Worker: BACKGOLD_SITE_ID and the binding. */
  const firstParty = (cache = fakeCache()): MiddlewareDeps & { cache: ReturnType<typeof fakeCache> } => ({
    env: { BACKGOLD_SITE_ID: SITE_ID, BACKGOLD_API: { fetch: vi.fn(api.fetch) }, BACKGOLD_API_ORIGIN: API_ORIGIN, SITE_URL: 'https://pinevalleyliberty.org', BACKGOLD_CACHE: fakeKv() },
    cache,
    buildId: 'b1',
  })
  /** An event page's render: it reads the pass, and for a pass holder it is theirs alone. */
  const eventPage = (passHolder: boolean) =>
    html({ headers: { 'Content-Type': 'text/html', 'X-Backgold-Reads-Guest-Pass': '1', ...(passHolder ? { 'Cache-Control': 'private, no-store' } : {}) } })
  const bgOf = (ctx: { locals: object }) => (ctx.locals as { backgold: BackgoldReady }).backgold

  it('hands a first-party render the pass as the event read’s options, and nothing for a malformed cookie, no cookie or a site key’s site', async () => {
    const held = fakeContext('/events/fall-rally', { cookies: { bg_guest: PASS } })
    await runMiddleware(held, html(), firstParty())
    expect(bgOf(held).eventReads).toEqual({ guestPass: PASS })
    for (const cookies of [{}, { bg_guest: 'has space' }, { bg_guest: '' }] as Record<string, string>[]) {
      const ctx = fakeContext('/events/fall-rally', { cookies })
      await runMiddleware(ctx, html(), firstParty())
      expect(bgOf(ctx).eventReads).toBeUndefined()
    }
    const keyed = fakeContext('/events/fall-rally', { cookies: { bg_guest: PASS } })
    await runMiddleware(keyed, html(), deps())
    expect(bgOf(keyed).eventReads).toBeUndefined()
    // The middleware's own reads (the site, redirects, the stream) never carry it.
    expect(api.headers.every((h) => !h.has('X-BackGold-Guest-Pass'))).toBe(true)
  })

  it('never answers a pass holder with the shared copy of an event’s page, and never stores theirs', async () => {
    const d = firstParty()
    const shared = await runMiddleware(fakeContext('/events/fall-rally'), eventPage(false), d)
    expect(shared.headers.get('X-Backgold-Cache')).toBe('MISS')
    expect(d.cache.stored.size).toBe(1)
    const tag = shared.headers.get('ETag')!

    // A pass holder, even one whose browser holds the shared copy's tag: the page is drawn for them.
    for (const headers of [{}, { 'If-None-Match': tag }] as Record<string, string>[]) {
      const next = eventPage(true)
      const res = await runMiddleware(fakeContext('/events/fall-rally', { cookies: { bg_guest: PASS }, headers }), next, d)
      expect(next).toHaveBeenCalled()
      expect(res.status).toBe(200)
      expect(res.headers.get('X-Backgold-Cache')).toBe('MISS')
      expect(res.headers.get('Cache-Control')).toBe('private, no-store')
      expect(res.headers.has('ETag')).toBe(false)
    }
    expect(d.cache.stored.size).toBe(1)

    // Everyone else still gets the shared copy, as before.
    const next = eventPage(false)
    const again = await runMiddleware(fakeContext('/events/fall-rally'), next, d)
    expect(next).not.toHaveBeenCalled()
    expect(again.headers.get('X-Backgold-Cache')).toBe('HIT')
    expect(again.headers.get('Cache-Control')).toBe('no-cache')
  })

  it('a pass holder on a page that reads no pass gets the cached page as anyone does', async () => {
    const d = firstParty()
    await runMiddleware(fakeContext('/issues'), html(), d)
    const next = html()
    const res = await runMiddleware(fakeContext('/issues', { cookies: { bg_guest: PASS } }), next, d)
    expect(next).not.toHaveBeenCalled()
    expect(res.headers.get('X-Backgold-Cache')).toBe('HIT')
  })

  it('a site key’s site holds no pass: its event page is answered from the cache whatever the cookie', async () => {
    const d = deps()
    await runMiddleware(fakeContext('/events/fall-rally'), eventPage(false), d)
    const next = eventPage(false)
    const res = await runMiddleware(fakeContext('/events/fall-rally', { cookies: { bg_guest: PASS } }), next, d)
    expect(next).not.toHaveBeenCalled()
    expect(res.headers.get('X-Backgold-Cache')).toBe('HIT')
  })
})
