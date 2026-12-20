// A whole-site preview (a `site` token on /preview, BackGold's "Copy preview
// link" and the site's preview address): the link's `path` is drawn by the
// site's own routes, the same components the live address draws, in preview
// mode. The middleware (middleware.ts) does it:
//
//   1. `locals.backgold` becomes the preview's: the site as it stands (the
//      `/site` read with the token), and a client made for this request alone
//      whose every read sends the token as X-BackGold-Preview and is never
//      stored (a fresh memory store; nothing reaches the Worker's KV, edge
//      cache or version memo). `preview` carries the token, and says whether
//      a convention site's event is still unpublished (the live `/site` names
//      no event, or another).
//   2. Astro renders `path` in place of /preview (`next(path)`, a rewrite: the
//      route sees `path` as its URL).
//   3. The answer is kept inside the preview (`keepInPreview`): every
//      internal link of the HTML, and an internal redirect, becomes
//      `/preview?bg_preview=<token>&path=<path>`. That is the one place a
//      preview's links are rewritten (`rewritePreviewHtml`): anchors'
//      `href`, a GET form's `action` (its fields ride along: /preview folds
//      every other query name into the path's query), and any
//      `data-bg-path` (a same-origin address a page's script fetches).
//      Script and style bodies are left as they are. A preview's answer is
//      never stored (PREVIEW_HEADERS, set by the middleware).

import type { BackgoldContent, SiteResponse } from '@backgold/content'
import type { BackgoldReady } from './context.js'

/** What `locals.backgold.preview` holds while a site preview is drawn. */
export interface SitePreview {
  /** The link's token: every read of the preview sends it, and every internal link carries it. */
  token: string
  /** True on a convention site whose bound event is not published (the live `/site` does not name it). */
  eventDraft: boolean
}

/** `locals.backgold` for a site preview: the live locals with the site as it stands, the preview's client, and no visitor or analytics. */
export function previewLocals(live: BackgoldReady, client: BackgoldContent, token: string, answer: SiteResponse): BackgoldReady {
  const eventDraft = answer.site.event !== null && answer.site.event.slug !== live.site.event?.slug
  const { analytics: _analytics, ...rest } = live
  return {
    ...rest,
    client,
    site: answer.site,
    orgName: answer.org_name,
    orgUrl: answer.org_url ?? null,
    legal: answer.legal,
    version: answer.version,
    visitor: null,
    visitorReads: undefined,
    eventReads: undefined,
    preview: { token, eventDraft },
  }
}

/** The address that draws site path `path` (its query included) inside the preview `token` names. */
export function previewPath(token: string, path: string): string {
  return `/preview?bg_preview=${encodeURIComponent(token)}&path=${encodeURIComponent(path)}`
}

/**
 * `href` inside the preview: an internal address (a site path, `/x`, or the
 * site's own origin + `/x`) becomes `/preview?bg_preview=<token>&path=<path
 * and query>` with its `#fragment` kept after; anything else (another origin,
 * `//host`, `#anchor`, `mailto:`, `tel:`, a static asset under `/_astro/`,
 * an address already inside the preview) is returned unchanged.
 */
export function previewHref(href: string, token: string, siteOrigin: string): string {
  const raw = href.trim()
  if (raw === '' || raw.startsWith('#') || raw.startsWith('//') || raw.startsWith('?')) return href
  let url: URL
  try {
    url = new URL(raw, `${siteOrigin}/`)
  } catch {
    return href
  }
  if (url.origin !== new URL(siteOrigin).origin) return href
  if (!raw.startsWith('/') && !/^https?:\/\//i.test(raw)) return href
  if (url.pathname.startsWith('/_astro/') || url.pathname === '/preview') return href
  return `${previewPath(token, `${url.pathname}${url.search}`)}${url.hash}`
}

const decode = (value: string) =>
  value.replace(/&(amp|quot|#39|#x27|lt|gt);/g, (_, name: string) => ({ amp: '&', quot: '"', '#39': "'", '#x27': "'", lt: '<', gt: '>' })[name]!)
const encode = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/** One tag with its internal addresses kept inside the preview (see the header). */
function rewriteTag(tag: string, token: string, siteOrigin: string): string {
  const name = /^<([a-z]+)/i.exec(tag)?.[1]?.toLowerCase()
  const attr = (attribute: string) => new RegExp(`(\\s${attribute}\\s*=\\s*)(?:"([^"]*)"|'([^']*)')`, 'i')
  let out = tag.replace(attr('data-bg-path'), (_m, lead: string, dq?: string, sq?: string) => `${lead}"${encode(previewHref(decode(dq ?? sq ?? ''), token, siteOrigin))}"`)
  if (name === 'a' || name === 'area') {
    out = out.replace(attr('href'), (_m, lead: string, dq?: string, sq?: string) => `${lead}"${encode(previewHref(decode(dq ?? sq ?? ''), token, siteOrigin))}"`)
  } else if (name === 'form') {
    const method = /\smethod\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(out)
    const get = !method || (method[1] ?? method[2] ?? method[3] ?? '').toLowerCase() === 'get'
    const action = attr('action').exec(out)
    const target = action ? decode(action[2] ?? action[3] ?? '') : ''
    const inside = get && action && previewHref(target, token, siteOrigin) !== target
    if (inside) {
      const url = new URL(target, `${siteOrigin}/`)
      out = out.replace(attr('action'), (_m, lead: string) => `${lead}"/preview"`)
      out += `<input type="hidden" name="bg_preview" value="${encode(token)}"><input type="hidden" name="path" value="${encode(`${url.pathname}${url.search}`)}">`
    }
  }
  return out
}

/** The HTML with every internal link, GET form and `data-bg-path` kept inside the preview; script and style bodies untouched. */
export function rewritePreviewHtml(html: string, token: string, siteOrigin: string): string {
  return html
    .split(/(<(?:script|style)\b[\s\S]*?<\/(?:script|style)\s*>)/i)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/<(?:a|area|form)\b[^>]*>|<[a-z][a-z0-9-]*\b[^>]*\sdata-bg-path\s*=[^>]*>/gi, (tag) => rewriteTag(tag, token, siteOrigin))))
    .join('')
}

/** The answer kept inside the preview: its HTML rewritten (rewritePreviewHtml), an internal redirect's Location too. */
export async function keepInPreview(response: Response, token: string, siteOrigin: string): Promise<Response> {
  const location = response.headers.get('Location')
  if (location !== null && response.status >= 300 && response.status < 400) {
    const headers = new Headers(response.headers)
    headers.set('Location', previewHref(location, token, siteOrigin))
    return new Response(null, { status: response.status, headers })
  }
  if (!(response.headers.get('Content-Type') ?? '').toLowerCase().includes('text/html')) return response
  const html = rewritePreviewHtml(await response.text(), token, siteOrigin)
  const headers = new Headers(response.headers)
  headers.delete('Content-Length')
  return new Response(html, { status: response.status, statusText: response.statusText, headers })
}
