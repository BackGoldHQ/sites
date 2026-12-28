// A convention's page (BRIEF §5B, board V10): an event whose convention
// read (`GET /events/<slug>/convention`, the client's `eventConvention`, a
// live read never stored at the edge) has a package or a published session
// is drawn as a convention at /events/<slug>, with its registration at
// /events/<slug>/register and its whole program at /events/<slug>/program;
// every other event keeps its RSVP page. What an event gets is decided by
// what it holds, never by a setting.
//
// A convention site (`site.event`, a site bound to one event, BRIEF §5B.5)
// draws the same sections at its own addresses: `/` its home, `/packages`,
// `/program`, `/speakers`, `/sponsors` and `/register` (ConventionPaths
// tells the components which addresses they link to), wherever the
// organization has published no page of its own. A page it has published
// there, or anywhere on the site, may be made of convention sections
// (CONVENTION_SECTION_TYPES), each drawing one of those blocks from the
// bound event with the section's own words, band and width, in the order
// the organization set in every phase: only the convention's own home
// (ConventionPage) moves the program up while the convention is under way.
//
// The words the page derives from the read live here, so the hero, the
// packages, the closing band and the phone's register bar say the same
// thing: the price line, the date range, a package's next price. Every date
// is the event's own day in its own time zone (UTC without one).

import type { Areas, BackgoldContent, Section } from '@backgold/content'
import { menuOf, safeHref } from '@backgold/astro/server'
import type { ConventionAddon, ConventionOffer, ConventionPackage, ConventionPackageWindow, ConventionSponsors, EventConvention, EventPhase } from '#contract/content-api'
import { EVENTS_PATH, eventPage, type EventDetail } from './events'
import { formatCount, listOf, text } from './format'
import { anchorIdOf } from './section'
import { money } from './store'

/** The query parameter /register reads the chosen package from (`?package=<id>`). */
export const PACKAGE_PARAM = 'package'

/** Where a convention's sections link: its page, its registration, and where its packages, program, speakers and sponsors are drawn in full. */
export interface ConventionPaths {
  /** True on a convention site, whose home and pages are the convention's own. */
  site: boolean
  page: string
  register: string
  program: string
  packages: string
  speakers: string
  sponsors: string
}

/** A convention on a host site: its page at /events/<slug>, with its registration and its whole program under it. */
export const conventionPaths = (slug: string): ConventionPaths => {
  const page = `${EVENTS_PATH}/${encodeURIComponent(slug)}`
  return { site: false, page, register: `${page}/register`, program: `${page}/program`, packages: `${page}#packages`, speakers: `${page}/program`, sponsors: page }
}

/** A convention site: the convention's own addresses at the site's root. */
export const SITE_PATHS: ConventionPaths = {
  site: true,
  page: '/',
  register: '/register',
  program: '/program',
  packages: '/packages',
  speakers: '/speakers',
  sponsors: '/sponsors',
}

/** A convention's subpage's own head: its first section's heading is the page's <h1>, under the convention's title linking back to it. */
export interface PageHead {
  title: string
  href: string
}

/** A package's Choose: the register address naming it. */
export const choosePath = (paths: ConventionPaths, packageId: string): string => `${paths.register}?${PACKAGE_PARAM}=${encodeURIComponent(packageId)}`

/** A convention site's own addresses, each the page it draws. */
export type SiteView = 'home' | 'packages' | 'program' | 'speakers' | 'sponsors' | 'register'

/** The convention site's page an address names (`/`, `/packages`, …), or null for any other. */
export function siteViewOf(pathname: string): SiteView | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (path === '/') return 'home'
  const view = path.slice(1)
  return view === 'packages' || view === 'program' || view === 'speakers' || view === 'sponsors' || view === 'register' ? view : null
}

/**
 * Which of a convention site's pages exist: each only when the event holds
 * what it shows, as the phase lets it (no packages once it is over). The
 * packages' page needs more than the home's one card to say: a second
 * package or an add-on (board V9's county convention, one package, has only
 * Home and Register).
 */
export function sitePages(c: EventConvention): Record<SiteView, boolean> {
  const after = c.phase === 'after'
  return {
    home: true,
    register: true,
    packages: !after && (c.offer.packages.length > 1 || (c.offer.packages.length > 0 && c.offer.addons.length > 0)),
    program: c.program.days.some((d) => d.sessions.length > 0),
    speakers: c.program.speakers.length > 0,
    sponsors: c.sponsors.tiers.length > 0 || (!after && c.sponsors.sponsorships.length > 0),
  }
}

/** The header's and the footer's links on a convention site: Packages, Program, Speakers and Sponsors, each only when its page exists. */
export function siteLinks(c: EventConvention): { label: string; href: string }[] {
  const pages = sitePages(c)
  return [
    { view: 'packages' as const, label: 'Packages' },
    { view: 'program' as const, label: 'Program' },
    { view: 'speakers' as const, label: 'Speakers' },
    { view: 'sponsors' as const, label: 'Sponsors' },
  ].flatMap(({ view, label }) => (pages[view] ? [{ label, href: SITE_PATHS[view] }] : []))
}

/** One page the organization wrote on a convention site, as the home's "Before you go" cards draw it. */
export interface WrittenPage {
  title: string
  href: string
  /** The page's own description (its SEO description); null when it has none. */
  description: string | null
}

/** The most pages the home's "Before you go" strip reads and draws. */
const WRITTEN_PAGES_MAX = 6

/**
 * The pages the organization has written on a convention site, in the order
 * its header menu (the saved `primary` menu, its Shows on rules applied as
 * the header applies them on the convention's pages) links them, a group's
 * links in place: each internal page link (kind `page`) once, never one of
 * the convention's own addresses, each read for its title and description.
 * A link whose page does not read (a list, a page since removed) is left out.
 */
export async function writtenPages(client: BackgoldContent): Promise<WrittenPage[]> {
  const menu = await client.menu('primary').catch(() => null)
  const own = new Set<string>(Object.values(SITE_PATHS).filter((v): v is string => typeof v === 'string'))
  const seen = new Set<string>()
  const links: { href: string; label: string }[] = []
  for (const node of menuOf(menu?.items ?? [], SITE_PATHS.page, null).flatMap((n) => [n, ...n.children])) {
    const path = node.kind === 'page' && node.rel === undefined && node.href ? /^\/[A-Za-z0-9][A-Za-z0-9_-]*$/.exec(node.href)?.[0] : undefined
    if (!path || own.has(path) || seen.has(path)) continue
    seen.add(path)
    links.push({ href: path, label: node.label })
  }
  const reads = await Promise.all(links.slice(0, WRITTEN_PAGES_MAX).map((link) => client.page(link.href.slice(1)).catch(() => null)))
  return reads.flatMap((read, i) =>
    read && !read.page.is_home ? [{ title: read.page.title?.trim() || links[i]!.label, href: links[i]!.href, description: read.page.meta.description?.trim() || null }] : [],
  )
}

/** The slug of the one event a site is bound to (`site.event`), or null; an api older than the field sends none. */
export const boundSlugOf = (site: { event?: { slug: string } | null }): string | null => site.event?.slug ?? null

/** A convention site's event: what its pages draw. */
export interface BoundConvention {
  event: EventDetail
  areas: Areas
  convention: EventConvention
}

const boundReads = new WeakMap<Request, Promise<BoundConvention | null>>()

/**
 * The bound event and its convention read, once per request however many
 * parts of the page ask (the routes and the Site layout's chrome); null
 * while the event has no public page, has no start date to draw (a draft in
 * a site preview may have none), or either read fails, which draws the
 * convention site's holding state.
 */
export function boundConvention(client: BackgoldContent, request: Request, slug: string): Promise<BoundConvention | null> {
  let read = boundReads.get(request)
  if (!read) {
    read = (async () => {
      try {
        const read = await eventPage(client, `${EVENTS_PATH}/${encodeURIComponent(slug)}`)
        const found = read && instant(read.event.starts_at ?? null) ? read : null
        const convention = found ? await conventionOf(client, found.event.slug) : null
        return found && convention ? { ...found, convention } : null
      } catch {
        return null
      }
    })()
    boundReads.set(request, read)
  }
  return read
}

/** The sub-address `/events/<slug>/register` or `/events/<slug>/program` names, or null for any other path. */
export function conventionRouteOf(pathname: string): { slug: string; kind: 'register' | 'program' } | null {
  const m = /^\/events\/([^/]+)\/(register|program)\/?$/.exec(pathname)
  if (!m) return null
  try {
    return { slug: decodeURIComponent(m[1]!), kind: m[2] as 'register' | 'program' }
  } catch {
    return null
  }
}

/**
 * The event's convention, or null: for an event the api has no convention
 * read for (404), an api without the read, and any failed read, so the
 * event keeps its RSVP page rather than failing.
 */
export async function conventionOf(client: BackgoldContent, slug: string): Promise<EventConvention | null> {
  try {
    return (await client.eventConvention(slug))?.convention ?? null
  } catch {
    return null
  }
}

/** Whether the event is drawn as a convention: it has a package or a published session. */
export const isConvention = (c: EventConvention): boolean =>
  c.offer.packages.length > 0 || c.program.days.some((d) => d.sessions.length > 0)

/** Whether the page takes registrations now: the hero's Register, the closing band and the register bar. */
export const registering = (c: EventConvention): boolean => c.phase === 'on_sale'

/** Whether any package can be chosen now. */
export const anyOnSale = (c: EventConvention): boolean => c.offer.packages.some((p) => p.state === 'on_sale')

interface Day {
  year: number
  month: number
  day: number
}

const formatters = new Map<string, Intl.DateTimeFormat>()

/** A formatter in the zone, UTC for a zone Intl does not know. */
function inZone(options: Intl.DateTimeFormatOptions, timeZone: string | null): Intl.DateTimeFormat {
  const key = `${JSON.stringify(options)}\n${timeZone ?? ''}`
  let format = formatters.get(key)
  if (!format) {
    try {
      format = new Intl.DateTimeFormat('en-US', { ...options, timeZone: timeZone ?? 'UTC' })
    } catch {
      format = new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' })
    }
    formatters.set(key, format)
  }
  return format
}

/** The instant, or null when it does not parse. */
function instant(value: string | null, lessMs = 0): Date | null {
  if (!value) return null
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? null : new Date(ms - lessMs)
}

function dayOf(date: Date, timeZone: string | null): Day {
  const parts = inZone({ year: 'numeric', month: 'numeric', day: 'numeric' }, timeZone).formatToParts(date)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: part('year'), month: part('month'), day: part('day') }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Jan 15": the day in the zone. */
const shortDay = (d: Day) => `${SHORT_MONTHS[d.month - 1]} ${d.day}`

/**
 * The last day a sale window (or anything else that ends at an instant) is
 * open, "Jan 15": the day of the instant before it ends, so a window that
 * ends at midnight closes on the day before.
 */
function lastDay(endsAt: string, timeZone: string | null): string | null {
  const end = instant(endsAt, 1)
  return end ? shortDay(dayOf(end, timeZone)) : null
}

/** "Nov 1": the day an instant falls on in the zone. */
function shortDayOf(value: string | null, timeZone: string | null): string | null {
  const at = instant(value)
  return at ? shortDay(dayOf(at, timeZone)) : null
}

/**
 * The convention's days in its zone: "April 14 to 16, 2028" ("March 30 to
 * April 2, 2028" across a month, with both years across a year, "April 14,
 * 2028" for one day), and how many calendar days it spans. Null when the
 * start does not parse.
 */
export function dateRange(startsAt: string, endsAt: string | null, timeZone: string | null): { label: string; days: number } | null {
  const start = instant(startsAt)
  if (!start) return null
  const a = dayOf(start, timeZone)
  const end = instant(endsAt)
  const b = end && end > start ? dayOf(end, timeZone) : a
  const days = Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000) + 1
  const first = `${MONTHS[a.month - 1]} ${a.day}`
  if (days <= 1) return { label: `${first}, ${a.year}`, days: 1 }
  const label =
    a.year !== b.year
      ? `${first}, ${a.year} to ${MONTHS[b.month - 1]} ${b.day}, ${b.year}`
      : a.month !== b.month
        ? `${first} to ${MONTHS[b.month - 1]} ${b.day}, ${b.year}`
        : `${first} to ${b.day}, ${b.year}`
  return { label, days }
}

/** "Friday to Sunday": the first and last weekday in the zone; null for one day. */
export function weekdays(startsAt: string, endsAt: string | null, timeZone: string | null): string | null {
  const start = instant(startsAt)
  const end = instant(endsAt)
  if (!start || !end || end <= start) return null
  const weekday = inZone({ weekday: 'long' }, timeZone)
  const [a, b] = [weekday.format(start), weekday.format(end)]
  const range = dateRange(startsAt, endsAt, timeZone)
  return range && range.days > 1 ? `${a} to ${b}` : null
}

/**
 * The line under the hero's calls, again in the closing band and the
 * register bar: while registration is announced, "Registration opens
 * November 1, 2027" (from `sales_open_at`), else "Registration is not open
 * yet" (BEFORE_SALES); while a package is on sale, the
 * lowest such price ("From $250" when the prices differ) and the open sale
 * period's label and last day ("Regular price until Jan 15"); nothing once
 * the convention is over, or with nothing on sale.
 */
export function priceLine(c: EventConvention, timeZone: string | null): string | null {
  if (c.phase === 'after') return null
  if (c.phase === 'announced') {
    const opens = instant(c.sales_open_at)
    if (!opens) return BEFORE_SALES
    const d = dayOf(opens, timeZone)
    return `Registration opens ${MONTHS[d.month - 1]} ${d.day}, ${d.year}`
  }
  const prices = c.offer.packages.filter((p) => p.state === 'on_sale' && p.price_cents !== null).map((p) => p.price_cents!)
  if (prices.length === 0) return null
  const lowest = Math.min(...prices)
  const price = prices.every((cents) => cents === lowest) ? money(lowest) : `From ${money(lowest)}`
  const open = c.offer.windows.find((w) => w.open)
  const until = open ? lastDay(open.ends_at, timeZone) : null
  return open && until ? `${price} · ${open.label} price until ${until}` : price
}

/** "then $300 after Jan 15": the window that follows a package's price; null when none does. */
export function nextPriceLine(window: ConventionPackageWindow | null, next: ConventionPackageWindow | null, timeZone: string | null): string | null {
  if (!next) return null
  const after = window ? lastDay(window.ends_at, timeZone) : null
  return after ? `then ${money(next.price_cents)} after ${after}` : `then ${money(next.price_cents)}`
}

/**
 * How far off the convention is, in the event's zone, counted in calendar
 * days from `now` (the request's moment): "412 days away", "Tomorrow",
 * "Today". Null once it has started, while its phase is `during` or `after`,
 * and when the start does not parse.
 */
export function daysAway(c: Pick<EventConvention, 'phase'>, startsAt: string, timeZone: string | null, now: Date): string | null {
  if (c.phase === 'during' || c.phase === 'after') return null
  const start = instant(startsAt)
  if (!start || start <= now) return null
  const [a, b] = [dayOf(now, timeZone), dayOf(start, timeZone)]
  const days = Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000)
  return days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${formatCount(days)} days away`
}

/**
 * The package a `?package=` value names, when it is one the convention read
 * lists and the convention is not over; null for anything else, so only an
 * id from the read is ever shown or forwarded to the registration frame.
 */
export function chosenPackage(c: Pick<EventConvention, 'phase' | 'offer'>, value: string | null): ConventionPackage | null {
  if (!value || c.phase === 'after') return null
  return c.offer.packages.find((p) => p.id === value) ?? null
}

/** What every place says while the convention is announced and its read gives no day registration opens. */
export const BEFORE_SALES = 'Registration is not open yet'

/** Whether the convention is announced: nothing on sale yet, and nothing may say or imply registration has closed. */
export const beforeSales = (c: Pick<EventConvention, 'phase'>): boolean => c.phase === 'announced'

/**
 * The day a package opens before sales, from the read: its own `opens_at`,
 * else the start of its first sale window still ahead of `now`, else the
 * convention's `sales_open_at`; null when the read gives none.
 */
function opensOn(p: ConventionPackage, salesOpenAt: string | null, now: Date): string | null {
  if (instant(p.opens_at)) return p.opens_at
  const window = p.windows.find((w) => (instant(w.starts_at) ?? now) > now)
  return window?.starts_at ?? (instant(salesOpenAt) ? salesOpenAt : null)
}

/**
 * A package's sale state in words, beside its price; null while it is on
 * sale. While the convention is announced (`before`), a package that is
 * closed or not open yet says only the day it opens ("Opens Mar 1") when the
 * read gives one, and nothing otherwise: the block says once that
 * registration is not open yet (packagesLine). Never "Registration closed"
 * before sales.
 */
export function stateWords(p: ConventionPackage, timeZone: string | null, before: { salesOpenAt: string | null; now: Date } | null = null): string | null {
  if (before && (p.state === 'closed' || p.state === 'not_open')) {
    const day = shortDayOf(opensOn(p, before.salesOpenAt, before.now), timeZone)
    return day ? `Opens ${day}` : null
  }
  switch (p.state) {
    case 'sold_out':
      return 'Sold out'
    case 'closed':
      return 'Registration closed'
    case 'not_open': {
      const day = shortDayOf(p.opens_at, timeZone)
      return day ? `Opens ${day}` : 'Not on sale yet'
    }
    case 'code':
      return 'Sold by access code'
    default:
      return null
  }
}

/** One kind a seat can hold, as the packages' table rows it. */
interface EntitlementRow {
  kind: string
  label: string
}

/** Every kind any package holds, in the order the packages first name them, labeled as the api labels them. */
export function entitlementRows(packages: ConventionPackage[]): EntitlementRow[] {
  const rows = new Map<string, string>()
  for (const p of packages) for (const e of p.entitlements) if (!rows.has(e.kind)) rows.set(e.kind, e.label)
  return [...rows].map(([kind, label]) => ({ kind, label }))
}

/** How many of a kind a seat of the package holds; 0 for none. */
export const countOf = (p: ConventionPackage, kind: string): number => p.entitlements.find((e) => e.kind === kind)?.count ?? 0

/**
 * Which listed packages already hold an add-on, in sentences. The read's
 * `included_in` names every package whose seat holds the kind the add-on is
 * grouped under, but a package may hold a count of that kind (two speaker
 * meals) while several add-ons grant it (five speaker meals to choose from).
 * So for an add-on whose kind n add-ons grant: the packages that hold at
 * least n are "Included in Full and Patron"; a package that holds fewer, c,
 * chooses: "Weekend includes one of your choice", "Market and Gold include 2
 * of your choice", one sentence a count, in the order the packages are
 * listed. An add-on with no group (merchandise) is "Included in" the packages
 * the read names. Empty when no listed package holds it.
 */
export function includedWords(addon: Pick<ConventionAddon, 'group' | 'included_in'>, offer: Pick<ConventionOffer, 'packages' | 'addons'>): string[] {
  const holders = offer.packages.filter((p) => addon.included_in.includes(p.id))
  if (holders.length === 0) return []
  const kind = addon.group?.kind
  if (!kind) return [`Included in ${listOf(holders.map((p) => p.name))}`]
  const granted = Math.max(1, offer.addons.filter((a) => a.entitlements.some((e) => e.kind === kind)).length)
  const whole = holders.filter((p) => countOf(p, kind) <= 0 || countOf(p, kind) >= granted)
  const choosing = new Map<number, string[]>()
  for (const p of holders) {
    const count = countOf(p, kind)
    if (count <= 0 || count >= granted) continue
    choosing.set(count, [...(choosing.get(count) ?? []), p.name])
  }
  return [
    ...(whole.length > 0 ? [`Included in ${listOf(whole.map((p) => p.name))}`] : []),
    ...[...choosing].map(([count, names]) => `${listOf(names)} ${names.length === 1 ? 'includes' : 'include'} ${count === 1 ? 'one' : formatCount(count)} of your choice`),
  ]
}

/** A speaker's bio as paragraphs: its blank lines split them; empty for none. */
export const bioParagraphs = (bio: string | null | undefined): string[] =>
  (bio ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

/**
 * Where "Become a sponsor" leads: the read's `purchase_url` (the event's
 * sponsor page on BackGold) while sponsorships are open and one is listed,
 * when it is a safe address; null draws no call.
 */
export function sponsorPurchaseHref(sponsors: Pick<ConventionSponsors, 'sponsorships_open' | 'sponsorships' | 'purchase_url'>): string | null {
  return sponsors.sponsorships_open && sponsors.sponsorships.length > 0 ? safeHref(sponsors.purchase_url ?? null) : null
}

/**
 * The packages' block's one line while the convention is announced, said
 * once under its heading: "Registration is not open yet" when some package
 * has no day it opens to say on its own; null otherwise, and in every other
 * phase.
 */
export function packagesLine(phase: EventPhase, salesOpenAt: string | null, packages: ConventionPackage[], now: Date): string | null {
  if (phase !== 'announced') return null
  const undated = packages.some((p) => (p.state === 'closed' || p.state === 'not_open') && opensOn(p, salesOpenAt, now) === null)
  return undated ? BEFORE_SALES : null
}

/**
 * The organization's own email sign-up among the convention site's areas
 * (a SignupCapture section an area item carries, the band a template site
 * draws Above the footer), when BackGold sent it with a frame to post to;
 * null when the site has none.
 */
export function signupOf(areas: Areas | null | undefined): Section | null {
  for (const items of Object.values(areas ?? {})) {
    for (const item of items) {
      const section = item.sections.find((s) => s.type === 'SignupCapture' && s.embed?.iframe)
      if (section) return section
    }
  }
  return null
}

/** Where the convention site's sign-up is drawn before sales: its anchor on Home and /register. */
export const SIGNUP_ANCHOR = 'convention-updates'

/**
 * The section types a convention site's pages are made of (BRIEF §5B.5):
 * each a plain section, with no data of its own, whose component
 * (components/sections/Convention*) draws the site's bound event at render
 * (siteConvention). Its copy, when set, takes the place of the kit's words
 * (wordsOf).
 */
export const CONVENTION_SECTION_TYPES = [
  'ConventionHero',
  'ConventionFacts',
  'ConventionPackages',
  'ConventionProgram',
  'ConventionSpeakers',
  'ConventionSponsors',
  'ConventionRegister',
  'ConventionPages',
] as const

/** Whether a section draws the bound event (CONVENTION_SECTION_TYPES). */
export const isConventionSection = (section: Pick<Section, 'type'>): boolean => (CONVENTION_SECTION_TYPES as readonly string[]).includes(section.type)

/** What a page's convention sections ask of the route: whether it holds any, whether it holds nothing else, and whether one is the registration frame (`ConventionRegister:frame`). */
export interface ConventionSections {
  holds: boolean
  only: boolean
  frame: boolean
}

/** A page's sections, as the route reads them for a convention site (ConventionSections). */
export function conventionSectionsOf(sections: Pick<Section, 'type' | 'variant'>[]): ConventionSections {
  const held = sections.filter(isConventionSection)
  return {
    holds: held.length > 0,
    only: held.length > 0 && held.length === sections.length,
    frame: held.some((s) => s.type === 'ConventionRegister' && s.variant === 'frame'),
  }
}

/** The layouts that carry a page's own head when they open it, as the convention site's own pages do (/packages, /program, /speakers, /register). */
const LEAD_LAYOUTS: Record<string, string> = {
  ConventionPackages: 'full',
  ConventionProgram: 'full',
  ConventionSpeakers: 'grid',
  ConventionRegister: 'frame',
}

/**
 * Whether a page opens with a convention section that carries its <h1>: the
 * hero (the event's title), the sponsors, or a layout in LEAD_LAYOUTS (its
 * heading, under the convention's title). PageSections then draws no title of
 * its own and marks that section as the page's lead (markLead).
 */
export function leadsWithConvention(sections: Pick<Section, 'type' | 'variant'>[]): boolean {
  const first = sections[0]
  if (!first) return false
  return first.type === 'ConventionHero' || first.type === 'ConventionSponsors' || (first.variant !== null && LEAD_LAYOUTS[first.type] === first.variant)
}

const leads = new WeakMap<object, string>()

/** Mark the section (by its id) that opens this request's page and carries its <h1>. */
export function markLead(locals: object, sectionId: string): void {
  leads.set(locals, sectionId)
}

/** Whether `section` is the one this request's page opens with (markLead): its heading is then the <h1>. */
export const isLead = (locals: object, section: Pick<Section, 'id'>): boolean => leads.get(locals) === section.id

/** What a section may read of the others on its page. */
type PageSection = Pick<Section, 'type' | 'options' | 'data'>

const pageSections = new WeakMap<object, PageSection[]>()

/** Mark the sections of the page this request draws (PageSections), for a section that links to another on the same page (seePackagesHref) or draws from it (lib/petition.ts pagePetition). */
export function markPageSections(locals: object, sections: PageSection[]): void {
  pageSections.set(locals, sections)
}

/** The sections of the page this request draws (markPageSections); none off a page. */
export const pageSectionsOf = (locals: object): PageSection[] => pageSections.get(locals) ?? []

/**
 * Where a convention section's hero sends "See the packages" (and "See what
 * is left"): the packages section on the same page, at its anchor id
 * (`#packages` when it sets none); else the convention site's /packages when
 * that page exists (sitePages); else nowhere, and the hero draws no such call.
 */
export function seePackagesHref(sections: Pick<Section, 'type' | 'options'>[], c: EventConvention): string | null {
  const held = sections.find((s) => s.type === 'ConventionPackages')
  if (held) return `#${anchorIdOf(held) ?? 'packages'}`
  return sitePages(c).packages ? SITE_PATHS.packages : null
}

/**
 * Whether a page made only of convention sections (`held.only`) draws what
 * its address draws without it: while the bound convention does not read
 * (null), and at one of the convention site's addresses (siteViewOf) whose
 * page the event does not hold (sitePages: no speakers at /speakers, say),
 * where the page's sections would draw nothing.
 */
export function pageFallsBack(held: ConventionSections, c: EventConvention | null, pathname: string): boolean {
  if (!held.only) return false
  if (c === null) return true
  const view = siteViewOf(pathname)
  return view !== null && !sitePages(c)[view]
}

const signups = new WeakSet<object>()

/** True the first time a request asks: the sign-up before sales is drawn once a page, at one anchor (SIGNUP_ANCHOR), however many sections offer it. */
export function claimSignup(locals: object): boolean {
  if (signups.has(locals)) return false
  signups.add(locals)
  return true
}

/** A convention section's own words: each null when the section leaves it empty, where the kit's words are drawn. */
export interface SectionWords {
  kicker: string | null
  heading: string | null
  /** The lede under the heading (Prose); null draws none. */
  body: string | null
}

/** A section's kicker, heading and body (SectionWords). */
export function wordsOf(section: Pick<Section, 'copy'>): SectionWords {
  const copy = section.copy ?? {}
  return { kicker: text(copy.kicker), heading: text(copy.heading), body: text(copy.body) }
}

/**
 * The convention a convention site's section draws: the site's bound event's
 * (boundConvention, the one read the route and the layout share), or null on
 * a site bound to no event and while the event's reads answer nothing, where
 * the section draws nothing.
 */
export async function siteConvention(locals: App.Locals, request: Request): Promise<BoundConvention | null> {
  const bg = locals.backgold
  if (bg.setup !== null) return null
  const slug = boundSlugOf(bg.site)
  return slug === null ? null : boundConvention(bg.client, request, slug)
}

/** An address of the convention site, unless it is the page being drawn: a section never links to the page it is on. */
export const unlessHere = (href: string, pathname: string): string | null => (href === (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname) ? null : href)
