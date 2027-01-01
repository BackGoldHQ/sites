// A convention: an event that has packages for sale or a published program.
// BackGold answers what it sells, its program and its sponsors with the
// client's `eventConvention(slug)`; this file reads it and works out what
// the components in src/components/convention/ say: where its pages are,
// the price line, a package's state, a session's times.
//
// It is drawn in two places:
//
// - On any site, at `/events/<slug>`, with `/events/<slug>/program` and
//   `/events/<slug>/register` under it (conventionPaths).
// - On a convention site, a site BackGold binds to one event (`site.event`),
//   at the site's own addresses (SITE_PATHS). The Convention sections draw
//   there too, and only there.
//
// Every price, count and the phase are as of the request, so nothing drawn
// from this read is stored. Each date is the event's own day in its own time
// zone (UTC without one). Registering is BackGold's: nothing here takes a
// name, a card or consent.

import type { Areas, BackgoldContent, ConventionAddon as Addon, ConventionPackage as Package, ConventionSession as Session, EventConvention as Convention, EventDetail as Event, Section } from '@backgold/content'
import { doNotStore, menuOf, safeHref, safeSrc } from '@backgold/astro/server'
import { formatPrice, listOf } from './format'

// ── Where its pages are ──────────────────────────────────────────────────────

/** Where a convention's parts link. */
interface ConventionPaths {
  /** True on a convention site, whose home is the convention's page. */
  site: boolean
  page: string
  register: string
  program: string
  packages: string
  speakers: string
  sponsors: string
}

/** A convention on any site, at its event's address. */
function conventionPaths(slug: string): ConventionPaths {
  const page = `/events/${encodeURIComponent(slug)}`
  return { site: false, page, register: `${page}/register`, program: `${page}/program`, packages: `${page}#packages`, speakers: `${page}/program#speakers`, sponsors: page }
}

/** A convention site's own addresses. */
export const SITE_PATHS: ConventionPaths = {
  site: true,
  page: '/',
  register: '/register',
  program: '/program',
  packages: '/packages',
  speakers: '/speakers',
  sponsors: '/sponsors',
}

/** The query name the registration reads the chosen package from. */
export const PACKAGE_PARAM = 'package'

/** A convention site's pages, by what each draws. */
export type SiteView = 'home' | 'packages' | 'program' | 'speakers' | 'sponsors' | 'register'

/**
 * Which pages a convention site has: each only when the event holds what it
 * shows. One package and no add-on are all on the home already, so they get
 * no page of their own; once the convention is over there are no packages.
 */
export function sitePages(c: Convention): Record<SiteView, boolean> {
  const { packages, addons } = c.offer
  return {
    home: true,
    register: true,
    packages: c.phase !== 'after' && (packages.length > 1 || (packages.length > 0 && addons.length > 0)),
    program: hasSessions(c),
    speakers: c.program.speakers.length > 0,
    sponsors: hasSponsors(c),
  }
}

// ── Reading it ───────────────────────────────────────────────────────────────

/** What every part of a convention is drawn from. */
export interface ConventionRead {
  event: Event
  /** The event's areas; the organization's email sign-up is found in them. */
  areas: Areas
  convention: Convention
  paths: ConventionPaths
}

/** What a part is given: the read, and the section whose band and words it wears. */
export interface PartProps extends Omit<ConventionRead, 'areas'> {
  section: Section
  /** 1 where the part's heading is the page's own; 2 otherwise. */
  level?: 1 | 2
}

export const hasSessions = (c: Convention): boolean => c.program.days.some((day) => day.sessions.length > 0)
/** Sponsorships are for sale until the convention is over. */
export const hasSponsors = (c: Convention): boolean => c.sponsors.tiers.length > 0 || (c.phase !== 'after' && c.sponsors.sponsorships.length > 0)
/** A package or a published session makes an event a convention. */
const isConvention = (c: Convention): boolean => c.offer.packages.length > 0 || hasSessions(c)

/**
 * The event at a slug when it is a convention, else null. A failed
 * convention read is null too, so the event keeps its plain page, and that
 * page is not stored.
 */
export async function conventionAt(client: BackgoldContent, slug: string): Promise<ConventionRead | null> {
  const found = await client.event(slug)
  if (!found) return null
  const convention = await client
    .eventConvention(found.event.slug)
    .then((read) => read?.convention ?? null)
    .catch(() => {
      doNotStore()
      return null
    })
  return convention && isConvention(convention) ? { ...found, convention, paths: conventionPaths(found.event.slug) } : null
}

const boundReads = new WeakMap<Request, Promise<ConventionRead | null>>()

/**
 * The event a convention site is bound to, read once per request however many
 * sections draw it. Null on any other site, and while the event has no public
 * page or a read fails: a section then draws nothing.
 */
export function siteConvention(bg: App.Locals['backgold'], request: Request): Promise<ConventionRead | null> {
  const slug = bg.setup === null ? bg.site.event?.slug : undefined
  if (bg.setup !== null || !slug) return Promise.resolve(null)
  let read = boundReads.get(request)
  if (!read) {
    read = Promise.all([bg.client.event(slug), bg.client.eventConvention(slug)]).then(
      ([found, answer]) => (found && answer && instant(found.event.starts_at) ? { ...found, convention: answer.convention, paths: SITE_PATHS } : null),
      () => null,
    )
    boundReads.set(request, read)
  }
  return read
}

/** The section a part is drawn in on BackGold's own addresses, where the organization made none: its type and band, and no words of its own. */
export function partSection(type: string, band: Section['band'], anchorId?: string): Section {
  return { id: `${type}-part`, type, band, bleed: 'full', variant: null, copy: {}, media: {}, links: [], options: anchorId ? { anchorId } : {} }
}

/**
 * What an address asks of its route on a convention site, from the sections
 * drawn there (a page's own, or those of a list's intro page) and its areas:
 * `draws`, whether one of them is a Convention section, and `registers`,
 * whether its own sections hold the registration frame. Neither on any other
 * site, where those sections draw nothing.
 */
export function conventionOn(bg: App.Locals['backgold'], { sections, areas }: { sections: Section[]; areas: Areas | null }): { draws: boolean; registers: boolean } {
  if (bg.setup !== null || !bg.site.event) return { draws: false, registers: false }
  const inAreas = Object.values(areas ?? {}).flatMap((items) => items.flatMap((item) => item.sections))
  return {
    draws: [...sections, ...inAreas].some((section) => section.type.startsWith('Convention')),
    registers: sections.some((section) => section.type === 'ConventionRegister' && section.variant === 'frame'),
  }
}

/** The organization's email sign-up among the event's areas, when BackGold sent its frame. */
export function signupOf(areas: Areas): Section | null {
  const sections = Object.values(areas).flatMap((items) => items.flatMap((item) => item.sections))
  return sections.find((section) => section.type === 'SignupCapture' && section.embed?.iframe) ?? null
}

const signedUp = new WeakSet<Request>()

/** True the first time a request asks: the sign-up is drawn once a page. */
export function claimSignUp(request: Request): boolean {
  const first = !signedUp.has(request)
  signedUp.add(request)
  return first
}

/** The areas with one section taken out: the sign-up, where the page draws it itself. */
export function areasWithout(areas: Areas, section: Section): Areas {
  const entries = Object.entries(areas).map(([name, items]) => [
    name,
    items.map((item) => ({ ...item, sections: item.sections.filter((s) => s !== section) })).filter((item) => item.sections.length > 0),
  ])
  return Object.fromEntries(entries) as Areas
}

/** A page the organization wrote, as "Before you go" lists it. */
interface WrittenPage {
  title: string
  href: string
  description: string | null
}

/**
 * The pages the organization wrote on a convention site: the page links of
 * its header menu, in order, six at most, the convention's own addresses left
 * out.
 */
export async function writtenPages(client: BackgoldContent): Promise<WrittenPage[]> {
  const menu = await client.menu('primary').catch(() => null)
  const own: unknown[] = Object.values(SITE_PATHS)
  const links = new Map<string, string>()
  for (const node of menuOf(menu?.items ?? [], '/', null).flatMap((n) => [n, ...n.children])) {
    if (node.kind === 'page' && node.href && /^\/[A-Za-z0-9][A-Za-z0-9_-]*$/.test(node.href) && !own.includes(node.href)) links.set(node.href, links.get(node.href) ?? node.label)
  }
  const pages = await Promise.all(
    [...links].slice(0, 6).map(async ([href, label]) => {
      const page = (await client.page(href.slice(1)).catch(() => null))?.page
      return page && !page.is_home ? { href, title: page.title?.trim() || label, description: page.meta.description?.trim() || null } : null
    }),
  )
  return pages.filter((page) => page !== null)
}

// ── Days and times ───────────────────────────────────────────────────────────

/** A formatter in the zone, or in UTC without one `Intl` knows. */
function inZone(options: Intl.DateTimeFormatOptions, zone: string | null): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: zone?.trim() || 'UTC' })
  } catch {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' })
  }
}

function instant(value: string | null | undefined): Date | null {
  const date = new Date(value ?? '')
  return Number.isNaN(date.getTime()) ? null : date
}

/** The calendar day an instant falls on in the zone, as a day number to count with. */
function dayNumber(date: Date, zone: string | null): number {
  const parts = inZone({ year: 'numeric', month: 'numeric', day: 'numeric' }, zone).formatToParts(date)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return Date.UTC(part('year'), part('month') - 1, part('day')) / 86_400_000
}

/** "Jan 15", or null when the value is no date. */
function shortDay(value: string | null, zone: string | null): string | null {
  const date = instant(value)
  return date && inZone({ month: 'short', day: 'numeric' }, zone).format(date)
}

/** The last day something that ends at an instant is open: one that ends at midnight closes the day before. */
function lastDay(endsAt: string, zone: string | null): string | null {
  const end = instant(endsAt)
  return end && shortDay(new Date(end.getTime() - 1).toISOString(), zone)
}

/** The convention's days: "April 14 to 16, 2028", how many they are, and "Friday to Sunday" when more than one. */
export function daysOf({ starts_at, ends_at, timezone }: Event): { label: string; count: number; weekdays: string | null } | null {
  const start = instant(starts_at)
  if (!start) return null
  const ends = instant(ends_at)
  const end = ends && ends > start ? ends : start
  const count = dayNumber(end, timezone) - dayNumber(start, timezone) + 1
  const format = (date: Date, options: Intl.DateTimeFormatOptions) => inZone(options, timezone).format(date)
  const whole = { month: 'long', day: 'numeric', year: 'numeric' } as const
  if (count === 1) return { label: format(start, whole), count, weekdays: null }
  const [from, to] = [start, end].map((date) => ({ year: format(date, { year: 'numeric' }), month: format(date, { month: 'long' }) }))
  const first = from!.year === to!.year ? format(start, { month: 'long', day: 'numeric' }) : format(start, whole)
  const last = from!.year === to!.year && from!.month === to!.month ? `${format(end, { day: 'numeric' })}, ${to!.year}` : format(end, whole)
  return { label: `${first} to ${last}`, count, weekdays: `${format(start, { weekday: 'long' })} to ${format(end, { weekday: 'long' })}` }
}

/** "412 days away", "Tomorrow" or "Today"; null once it has started. */
export function daysAway(c: Convention, event: Event, now = new Date()): string | null {
  const start = instant(event.starts_at)
  if (!start || start <= now || c.phase === 'during' || c.phase === 'after') return null
  const days = dayNumber(start, event.timezone) - dayNumber(now, event.timezone)
  return days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${count(days)} days away`
}

/** The venue, or "Online" for a virtual event with none. */
export const placeOf = (event: Event): string | null => event.venue ?? event.location ?? (event.is_virtual ? 'Online' : null)

/** A session's clock times in the event's zone, and that zone's name ("Central Time") to say once. */
export function clockOf(zone: string | null): { time: (at: string) => string | null; zone: string } {
  const clock = inZone({ hour: 'numeric', minute: '2-digit' }, zone)
  const name = inZone({ timeZoneName: 'longGeneric' }, zone).formatToParts(new Date()).find((part) => part.type === 'timeZoneName')?.value
  const known = clock.resolvedOptions().timeZone !== 'UTC'
  return {
    time: (at) => {
      const date = instant(at)
      return date && clock.format(date)
    },
    zone: (known && name) || 'UTC',
  }
}

// ── What it says about its sales ─────────────────────────────────────────────

/** 1200 → "1,200". */
export const count = (n: number): string => n.toLocaleString('en-US')

/** "Banquet × 2": a thing a seat or a sponsorship holds, its count only past one. */
export const held = ({ label, count: n }: { label: string; count: number }): string => (n > 1 ? `${label} × ${count(n)}` : label)

/**
 * The one line about registration, said the same by the hero, the closing
 * call and the registration page: before sales, when registration opens (or
 * that it is not open yet); on sale, the lowest price and how long it lasts
 * ("From $250 · Early price until Sep 30"). Null with nothing to say.
 */
export function salesLine(c: Convention, zone: string | null): string | null {
  if (c.phase === 'after') return null
  if (c.phase === 'announced') {
    const opens = instant(c.sales_open_at)
    return opens ? `Registration opens ${inZone({ month: 'long', day: 'numeric', year: 'numeric' }, zone).format(opens)}` : 'Registration is not open yet'
  }
  const prices = c.offer.packages.flatMap((p) => (p.state === 'on_sale' && p.price_cents !== null ? [p.price_cents] : []))
  if (prices.length === 0) return null
  const lowest = Math.min(...prices)
  const price = `${prices.every((cents) => cents === lowest) ? '' : 'From '}${formatPrice(lowest)}`
  const open = c.offer.windows.find((window) => window.open)
  const until = open && lastDay(open.ends_at, zone)
  return until ? `${price} · ${open.label} price until ${until}` : price
}

/** The day a package opens: its own, else its next sale window's, else the convention's. */
function opensOn(p: Package, c: Convention, zone: string | null): string | null {
  const next = p.windows.find((window) => (instant(window.starts_at)?.getTime() ?? 0) > Date.now())
  return shortDay(p.opens_at, zone) ?? shortDay(next?.starts_at ?? null, zone) ?? shortDay(c.sales_open_at, zone)
}

/** What a package costs and whether it can be chosen now, each null when there is nothing to say. */
interface PackageOffer {
  price: string | null
  /** "then $300 after Jan 15". */
  next: string | null
  /** "10 left". */
  left: string | null
  /** Why it cannot be chosen: "Sold out", "Opens Mar 1", "Registration closed". */
  state: string | null
  canChoose: boolean
  needsCode: boolean
}

/**
 * Before sales nothing says registration has closed: a package that is not
 * open gives the day it opens when BackGold has one, and otherwise says
 * nothing (saysNotOpen says it once for all of them).
 */
export function offerOf(p: Package, c: Convention, zone: string | null): PackageOffer {
  const before = c.phase === 'announced'
  const opens = p.state === 'not_open' || (before && p.state === 'closed') ? opensOn(p, c, zone) : null
  const states: Record<Package['state'], string | null> = {
    on_sale: null,
    sold_out: 'Sold out',
    closed: before ? opens && `Opens ${opens}` : 'Registration closed',
    not_open: opens ? `Opens ${opens}` : before ? null : 'Not on sale yet',
    code: 'Sold by access code',
  }
  const after = p.window && lastDay(p.window.ends_at, zone)
  const selling = p.state === 'on_sale' || p.state === 'not_open'
  return {
    price: p.state === 'code' ? null : formatPrice(p.price_cents),
    next: selling && p.next_window ? `then ${formatPrice(p.next_window.price_cents)}${after ? ` after ${after}` : ''}` : null,
    left: p.state === 'on_sale' && !before && p.seats_left ? `${count(p.seats_left)} left` : null,
    state: states[p.state],
    canChoose: p.state === 'on_sale' && !before,
    needsCode: p.state === 'code' && !before,
  }
}

/** Whether the packages say, once, that registration is not open yet: before sales, when one of them has no day to give. */
export const saysNotOpen = (c: Convention, zone: string | null): boolean =>
  c.phase === 'announced' && c.offer.packages.some((p) => (p.state === 'closed' || p.state === 'not_open') && opensOn(p, c, zone) === null)

/** The registration's address, opened on a package. */
export const chooseHref = (paths: ConventionPaths, p: Package): string => `${paths.register}?${PACKAGE_PARAM}=${encodeURIComponent(p.id)}`

/** The package an address names, only when it is one this convention lists and it is not over. */
export const chosenPackage = (c: Convention, id: string | null): Package | null => (c.phase === 'after' ? null : (c.offer.packages.find((p) => p.id === id) ?? null))

/** Everything a seat of any package holds, in the order the packages name it: the comparison's rows. */
export function includedKinds(packages: Package[]): { kind: string; label: string }[] {
  const kinds = new Map<string, string>()
  for (const { kind, label } of packages.flatMap((p) => p.entitlements)) if (!kinds.has(kind)) kinds.set(kind, label)
  return [...kinds].map(([kind, label]) => ({ kind, label }))
}

/** How many of a kind a seat of the package holds; 0 for none. */
export const heldBy = (p: Package, kind: string): number => p.entitlements.find((e) => e.kind === kind)?.count ?? 0

/**
 * Which packages already hold an add-on, in words. A package may hold fewer
 * of a kind than there are add-ons of it (two meals of the five on offer):
 * its seat then chooses, and the words say so.
 */
export function includedIn(addon: Addon, { packages, addons }: Convention['offer']): string[] {
  const holders = packages.filter((p) => addon.included_in.includes(p.id))
  const kind = addon.group?.kind
  const offered = kind ? addons.filter((a) => a.entitlements.some((e) => e.kind === kind)).length : 0
  const chooses = new Map<number, string[]>()
  for (const p of holders) {
    const n = kind ? heldBy(p, kind) : 0
    const some = n > 0 && n < offered ? n : 0
    chooses.set(some, [...(chooses.get(some) ?? []), p.name])
  }
  return [...chooses].sort(([a], [b]) => a - b).map(([n, names]) =>
    n === 0 ? `Included in ${listOf(names)}` : `${listOf(names)} ${names.length === 1 ? 'includes' : 'include'} ${n === 1 ? 'one' : count(n)} of your choice`,
  )
}

/** Where a sponsorship is bought, on BackGold; null while none is for sale. */
export const sponsorHref = ({ sponsorships_open, sponsorships, purchase_url }: Convention['sponsors']): string | null =>
  sponsorships_open && sponsorships.length > 0 ? safeHref(purchase_url) : null

// ── Its program ──────────────────────────────────────────────────────────────

/** The id a day's heading carries on the whole program. */
export const dayId = (date: string): string => `program-${date.replace(/[^0-9A-Za-z-]/g, '')}`

/** The kinds that say how a session runs; the others its title already says. */
const KINDS: Partial<Record<Session['kind'], string>> = { training: 'Training', meal: 'Meal', caucus: 'Caucus', committee: 'Committee', press: 'Press' }

/** Who may attend most sessions, said once over the program; a session then says only where it differs. */
export function commonGate(c: Convention): { gate: string; always: boolean } | null {
  const gates = new Map<string, number>()
  for (const { gate } of c.program.days.flatMap((day) => day.sessions)) gates.set(gate, (gates.get(gate) ?? 0) + 1)
  const [most] = [...gates].sort((a, b) => b[1] - a[1])
  return most ? { gate: most[0], always: gates.size === 1 } : null
}

/** A session's room and speakers, and its kind, track, gate and places left, in words. */
export function sessionWords(session: Session, { rooms, tracks, speakers }: Convention['program'], gate: string | undefined): { where: string; facts: string[] } {
  const room = rooms.find((r) => r.id === session.room_id)?.name
  const names = session.speaker_ids.flatMap((id) => speakers.find((s) => s.id === id)?.name ?? [])
  const track = tracks.find((t) => t.id === session.track_id)?.name
  const kind = KINDS[session.kind]
  const left = session.seats_left
  const places = left === null ? null : left <= 0 ? 'Full' : left === 1 ? '1 place left' : `${count(left)} places left`
  const facts = [kind?.toLowerCase() === track?.trim().toLowerCase() ? null : kind, track, session.gate === gate ? null : session.gate, places]
  return { where: [room, names.join(', ')].filter(Boolean).join(' · '), facts: facts.filter((fact): fact is string => !!fact) }
}

// ── Its pages' heads ─────────────────────────────────────────────────────────

/** The description and picture every convention page gives its `<head>`. */
export const conventionHead = (event: Event): { description?: string; image?: string } => ({
  description: [daysOf(event)?.label, placeOf(event)].filter(Boolean).join(' · ') || undefined,
  image: safeSrc(event.image_url) ?? undefined,
})
