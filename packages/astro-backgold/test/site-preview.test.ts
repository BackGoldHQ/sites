// A whole-site preview (server/site-preview.ts, the middleware's `site` token
// path): the link's path drawn by the site's own routes in preview mode, its
// reads all carrying the token, nothing stored, and every internal link kept
// inside the preview.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runMiddleware, type MiddlewareDeps } from '../src/middleware.js'
import type { BackgoldReady } from '../src/server/context.js'
import type { BackgoldEnv } from '../src/server/env.js'
import { NOT_A_SITE_PATH, PREVIEW_HEADERS, sitePathOf } from '../src/server/preview.js'
import { keepInPreview, previewHref, rewritePreviewHtml } from '../src/server/site-preview.js'
import { API_ORIGIN, SITE_ID, SITE_TOKEN, fakeApi, fakeCache, fakeContext, fakeKv, type FakeApi } from './fixtures.js'

const ORIGIN = 'https://pinevalleyliberty.org'
const T = 'tok_site.0a1b2c'
const inside = (path: string) => `/preview?bg_preview=${encodeURIComponent(T)}&path=${encodeURIComponent(path)}`

describe('previewHref', () => {
  it('keeps a site path, its query and its fragment inside the preview', () => {
    expect(previewHref('/', T, ORIGIN)).toBe(inside('/'))
    expect(previewHref('/packages', T, ORIGIN)).toBe(inside('/packages'))
    expect(previewHref('/register?package=ett_7c2&x=1', T, ORIGIN)).toBe(inside('/register?package=ett_7c2&x=1'))
    expect(previewHref('/program#day-2', T, ORIGIN)).toBe(`${inside('/program')}#day-2`)
    expect(previewHref(`${ORIGIN}/about`, T, ORIGIN)).toBe(inside('/about'))
  })

  it('leaves everything else as it is', () => {
    for (const href of ['#packages', 'mailto:a@example.org', 'tel:+15551234', 'https://example.org/x', '//example.org/x', '/_astro/site.abc123.css', inside('/x'), 'https://api.backgold.com/embed/e/x?bg_preview=t', '?q=1', '']) {
      expect(previewHref(href, T, ORIGIN)).toBe(href)
    }
  })
})

describe('rewritePreviewHtml', () => {
  it('rewrites anchors, GET forms and data-bg-path, decoding and re-encoding the attribute', () => {
    const html = [
      '<a class="x" href="/register?package=a&amp;b=1">Choose</a>',
      "<a href='/news#latest'>News</a>",
      '<a href="https://example.org/">Out</a>',
      '<form action="/blog" role="search"><input name="q"></form>',
      '<form method="post" action="/_backgold/sign-out"></form>',
      '<div data-bg-path="/archive/index.json"></div>',
    ].join('\n')
    const out = rewritePreviewHtml(html, T, ORIGIN)
    expect(out).toContain(`<a class="x" href="${inside('/register?package=a&b=1').replace(/&/g, '&amp;')}">`)
    expect(out).toContain(`href="${inside('/news').replace(/&/g, '&amp;')}#latest"`)
    expect(out).toContain('<a href="https://example.org/">Out</a>')
    expect(out).toContain('<form action="/preview" role="search"><input type="hidden" name="bg_preview" value="tok_site.0a1b2c"><input type="hidden" name="path" value="/blog"><input name="q"></form>')
    expect(out).toContain('<form method="post" action="/_backgold/sign-out"></form>')
    expect(out).toContain(`data-bg-path="${inside('/archive/index.json').replace(/&/g, '&amp;')}"`)
  })

  it('never touches a script or a style', () => {
    const html = '<script>const a = \'<a href="/x">\'</script><style>a[href="/y"]{}</style><a href="/z">z</a>'
    const out = rewritePreviewHtml(html, T, ORIGIN)
    expect(out.startsWith('<script>const a = \'<a href="/x">\'</script><style>a[href="/y"]{}</style>')).toBe(true)
    expect(out).toContain(`href="${inside('/z').replace(/&/g, '&amp;')}"`)
  })
})

describe('keepInPreview', () => {
  it('keeps an internal redirect inside the preview and leaves a non-HTML answer alone', async () => {
    const moved = await keepInPreview(new Response(null, { status: 302, headers: { Location: '/register?package=a' } }), T, ORIGIN)
    expect(moved.headers.get('Location')).toBe(inside('/register?package=a'))
    const ics = await keepInPreview(new Response('<a href="/x">', { headers: { 'Content-Type': 'text/calendar' } }), T, ORIGIN)
    expect(await ics.text()).toBe('<a href="/x">')
  })
})

describe('sitePathOf: the link\'s path is untrusted', () => {
  it('draws a site path, and the site\'s 404 for anything else', () => {
    expect(sitePathOf(null)).toBe('/')
    expect(sitePathOf('')).toBe('/')
    expect(sitePathOf('/packages')).toBe('/packages')
    expect(sitePathOf('/register?package=ett_7c2')).toBe('/register?package=ett_7c2')
    for (const evil of ['/\\evil.com', '/%5Cevil.com', '/%5cevil.com', '//evil.com', 'https://evil.com', '/%2F%2Fevil.com', '/a/../b', '/a/%2e%2e/b', '/x y', '/preview', '/preview/x', 'evil.com', '/a%0Ab', '/%00', '/a/%2F/b', '/%E0%A4%A']) {
      expect(sitePathOf(evil), evil).toBe(NOT_A_SITE_PATH)
    }
  })
})

describe('the middleware with a site token', () => {
  let api: FakeApi
  beforeEach(() => {
    api = fakeApi(184)
    vi.stubGlobal('fetch', api.fetch)
  })
  afterEach(() => vi.unstubAllGlobals())

  /** First-party, the dispatched form: the binding, and the request's X-BackGold-Site. */
  const deps = (cache = fakeCache()): MiddlewareDeps & { cache: ReturnType<typeof fakeCache> } => ({
    env: { BACKGOLD_API: { fetch: api.fetch }, BACKGOLD_API_ORIGIN: API_ORIGIN, BACKGOLD_CACHE: fakeKv() } as BackgoldEnv,
    cache,
    buildId: 'b1',
  })
  const link = (query: string) => fakeContext(`/preview?${query}`, { headers: { 'X-BackGold-Site': SITE_ID } })
  const page = (body = '<html><a href="/program">Program</a></html>') => vi.fn(async (_rewrite?: string) => new Response(body, { headers: { 'Content-Type': 'text/html' } }))

  it('draws the path with the site as it stands, every read sending the token, nothing stored', async () => {
    const ctx = link(`bg_preview=${encodeURIComponent(SITE_TOKEN)}&path=%2Fpackages`)
    const next = page()
    const d = deps()
    const res = await runMiddleware(ctx, next, d)
    expect(next).toHaveBeenCalledWith('/packages')
    for (const [name, value] of Object.entries(PREVIEW_HEADERS)) expect(res.headers.get(name)).toBe(value)
    expect(await res.text()).toBe(`<html><a href="${`/preview?bg_preview=${encodeURIComponent(SITE_TOKEN)}&path=${encodeURIComponent('/program')}`.replace(/&/g, '&amp;')}">Program</a></html>`)
    const bg = (ctx.locals as { backgold: PreviewBg }).backgold
    expect(bg.preview).toEqual({ token: SITE_TOKEN, eventDraft: true })
    expect(bg.site.event).toEqual({ slug: 'state-convention' })
    expect(bg.analytics).toBeUndefined()
    const before = api.headers.length
    await bg.client.page('home')
    await bg.client.site()
    for (const headers of api.headers.slice(before)) expect(headers.get('X-BackGold-Preview')).toBe(SITE_TOKEN)
    expect(d.cache.stored.size).toBe(0)
    expect(ctx.setCookies).toEqual([])
  })

  it('folds a GET form\'s fields into the path, and draws the 404 for a path that is not a site path', async () => {
    const searched = page()
    await runMiddleware(link(`bg_preview=${encodeURIComponent(SITE_TOKEN)}&path=%2Fblog&q=levy`), searched, deps())
    expect(searched).toHaveBeenCalledWith('/blog?q=levy')
    for (const evil of ['/\\evil.com', '/%5Cevil.com', '//evil.com', 'https://evil.com']) {
      const next = page()
      const res = await runMiddleware(link(`bg_preview=${encodeURIComponent(SITE_TOKEN)}&path=${encodeURIComponent(evil)}`), next, deps())
      expect(next, evil).toHaveBeenCalledWith(NOT_A_SITE_PATH)
      expect(res.headers.get('Location')).toBeNull()
    }
  })

  it('leaves a page token to the preview page, read once', async () => {
    const next = page()
    await runMiddleware(link('bg_preview=tok_good&path=%2F'), next, deps())
    expect(next).toHaveBeenCalledWith()
    expect(api.calls.filter((url) => url.pathname.endsWith('/preview/tok_good'))).toHaveLength(1)
  })

  it('never sends the header on a live request, even when the request carries one', async () => {
    const ctx = fakeContext('/packages', { headers: { 'X-BackGold-Site': SITE_ID, 'X-BackGold-Preview': SITE_TOKEN } })
    await runMiddleware(ctx, page(), deps())
    const bg = (ctx.locals as { backgold: PreviewBg }).backgold
    await bg.client.page('home')
    expect(bg.preview).toBeUndefined()
    expect(api.headers.length).toBeGreaterThan(0)
    for (const headers of api.headers) expect(headers.has('X-BackGold-Preview')).toBe(false)
  })

  it('answers a miss under /_astro/ with a plain 404, never a page', async () => {
    const next = page()
    const res = await runMiddleware(fakeContext('/_astro/missing.abc123.js', { headers: { 'X-BackGold-Site': SITE_ID } }), next, deps())
    expect(res.status).toBe(404)
    expect(await res.text()).toBe('Not found')
    expect(next).not.toHaveBeenCalled()
  })
})

type PreviewBg = BackgoldReady
