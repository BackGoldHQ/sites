// A convention's addresses (src/lib/convention.ts says what makes an event
// one), each only where nothing the organization published answers.
//
// On any site, `/events/<slug>` is the convention's page
// (src/components/convention/ConventionPage.astro) in place of the event's
// plain one, `/events/<slug>/program` its whole program and
// `/events/<slug>/register` its registration, BackGold's frame. For any
// other event, and when the convention read fails, this answers null: the
// next reader (event.ts) draws the event's own page, and the other two are
// the 404.
//
// On a convention site (`site.event`, a site bound to one event), `/` is that
// page, and `/packages`, `/program`, `/speakers`, `/sponsors` and `/register`
// are its parts, each only when the event holds what it shows. The event's
// own addresses lead there with a 302, since a site can be unbound and a
// browser keeps a 301. While the event cannot be read, `/` says the page is
// not open yet and the others are the 404.
//
// Each page prints prices, counts or the phase, so none is stored. The
// registration is never indexed.

import ConventionHolding from '../../components/convention/ConventionHolding.astro'
import ConventionPage from '../../components/convention/ConventionPage.astro'
import ConventionSubpage from '../../components/convention/ConventionSubpage.astro'
import { PACKAGE_PARAM, SITE_PATHS, areasWithout, conventionAt, conventionHead, signupOf, siteConvention, sitePages, type ConventionRead, type SiteView } from '../convention'
import type { RouteAnswer, RouteContext, RouteReader } from './index'

/** `/events/<slug>` and the two addresses under it, with the slugs the api accepts. */
const EVENT_PATH = /^\/events\/([A-Za-z0-9_-]{1,200})(?:\/(program|register))?\/?$/
const SITE_PATH = /^\/(?:(packages|program|speakers|sponsors|register)\/?)?$/

const TITLES: Record<SiteView, string | null> = { home: null, packages: 'Packages', program: 'Program', speakers: 'Speakers', sponsors: 'Sponsors', register: 'Register' }

/** A page of the convention. `siteName` ends its title, except on a convention site, which is named for it. */
function pageOf(read: ConventionRead, view: SiteView, siteName: string | null): RouteAnswer {
  const { event, convention, paths, areas } = read
  // Before sales these two draw the organization's sign-up themselves, so the areas do not draw it again.
  const signup = paths.site && convention.phase === 'announced' && (view === 'home' || view === 'register') ? signupOf(areas) : null
  return {
    component: view === 'home' ? ConventionPage : ConventionSubpage,
    props: { ...read, view },
    head: {
      ...conventionHead(event),
      title: [TITLES[view], event.title, siteName].filter(Boolean).join(' · '),
      canonicalPath: view === 'home' ? paths.page : paths[view],
      noindex: view === 'register',
    },
    areas: signup ? areasWithout(areas, signup) : areas,
    noStore: true,
    readsQuery: view === 'register' ? PACKAGE_PARAM : undefined,
  }
}

/** A convention site's own page at the address; null for any other address. */
async function siteAnswer(ctx: RouteContext): Promise<RouteAnswer | null> {
  const path = SITE_PATH.exec(ctx.pathname)
  if (!path) return null
  const view = (path[1] ?? 'home') as SiteView
  const read = await siteConvention(ctx.bg, ctx.request)
  if (read) return sitePages(read.convention)[view] ? pageOf(read, view, null) : null
  if (view !== 'home') return null
  return { component: ConventionHolding, props: { orgName: ctx.orgName }, head: { title: ctx.siteName, canonicalPath: '/', noindex: true }, noStore: true }
}

export const readConvention: RouteReader = async (ctx) => {
  const { bg, url, pathname, resolved, siteName } = ctx
  if (resolved.kind !== 'not_found') return null
  const bound = bg.site.event?.slug
  const [, slug, part] = EVENT_PATH.exec(pathname) ?? []
  if (!slug) return bound ? siteAnswer(ctx) : null
  const view = (part ?? 'home') as 'home' | 'program' | 'register'
  if (slug === bound) {
    const to = view === 'home' ? SITE_PATHS.page : SITE_PATHS[view]
    return new Response(null, { status: 302, headers: { Location: `${to}${url.search}`, 'Cache-Control': 'no-store' } })
  }
  const read = await conventionAt(bg.client, slug)
  return read && pageOf(read, view, siteName)
}
