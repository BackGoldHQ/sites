// An event a connected organization shares (`shared_by`): every read of GET
// /events asks for them, every EventsList layout links one to its page on
// that organization's own address and says whose it is, and nothing on this
// site stands in for its page (no `/events/<slug>`, no `.ics` of its own).
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { BackgoldContent, Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import { sections } from '../src/components/sections'
import { eventsOf } from '../src/components/sections/EventsList/events'
import { eventLinks, eventsCalendar, eventsListing, monthEvents, tabsFor, todayIn } from '../src/lib/events'

const SENDER = 'https://events.travislp.org/fall-picnic'
const now = todayIn('UTC')
const at = (hour: number) => new Date(Date.UTC(now.year, now.monthIndex, now.day, hour)).toISOString()

const row = (over: Record<string, unknown>) => ({
  starts_at: at(18),
  ends_at: null,
  timezone: 'UTC',
  location: 'Zilker Park',
  is_virtual: false,
  type: 'rally',
  sells_tickets: false,
  tickets_url: null,
  registration_closed: false,
  lat: 30.27,
  lng: -97.77,
  ...over,
})
const own = row({ id: 'evt_own', title: 'Town hall', url: 'https://pinevalley.backgold.com/events/town-hall' })
const shared = row({ id: 'evt_shared', title: 'Fall picnic', url: SENDER, shared_by: 'Travis <County> & Friends' })

const sectionOf = (items: unknown[], variant: string | null = null, options: Record<string, unknown> = {}) =>
  ({ id: 'EventsList-1', type: 'EventsList', band: 'plain', bleed: 'full', variant, copy: { heading: 'Events' }, options, media: {}, links: [], data: { source: 'events', items } }) as unknown as Section

/** A client whose GET /events answers `rows`, and what it was asked. */
function feed(rows: unknown[] = [own, shared]) {
  const asked: Record<string, string | undefined>[] = []
  const client = {
    raw: async (_path: string, query: Record<string, string | undefined>) => {
      asked.push(query)
      return { events: rows, types: [{ key: 'rally', label: 'Rally', upcoming: 2 }], next_cursor: null }
    },
  } as unknown as BackgoldContent
  return { asked, client }
}

describe('eventLinks', () => {
  it("is this site's addresses for an event of its own", () => {
    expect(eventLinks(own)).toEqual({ page: '/events/town-hall', tickets: '/events/town-hall', calendar: '/events/town-hall.ics', sharedBy: null })
  })

  it("is the other organization's addresses as given for a shared one, with no calendar file", () => {
    const app = 'https://app.backgold.com/e/travis-lp/fall-picnic?x=1#top'
    expect(eventLinks({ ...shared, url: app })).toEqual({ page: app, tickets: app, calendar: null, sharedBy: 'Travis <County> & Friends' })
    expect(eventLinks({ ...shared, tickets_url: `${SENDER}/tickets` })).toMatchObject({ page: SENDER, tickets: `${SENDER}/tickets` })
  })

  it('never stands a page of this site in for a shared event whose address is not one', () => {
    for (const url of [null, '', '/events/fall-picnic', 'javascript:alert(1)']) expect(eventLinks({ ...shared, url }).page).toBeNull()
  })
})

describe('eventsOf', () => {
  it("names the sender, sends each link to its address and asks for no counts of it", () => {
    const [ours, theirs] = eventsOf(sectionOf([own, { ...shared, sells_tickets: true, tickets_url: `${SENDER}/tickets` }]))
    expect(ours).toMatchObject({ id: 'evt_own', sharedBy: null, link: { href: '/events/town-hall', rel: undefined }, calendar: { href: '/events/town-hall.ics' } })
    expect(theirs).toMatchObject({
      id: null,
      sharedBy: 'Travis <County> & Friends',
      link: { href: SENDER, rel: 'noopener' },
      action: { label: 'Get tickets', href: `${SENDER}/tickets`, rel: 'noopener' },
      calendar: null,
    })
  })
})

describe('the EventsList layouts', () => {
  let container: AstroContainer
  beforeAll(async () => {
    container = await AstroContainer.create()
  })
  const site = { brand: null, theme: null, style: null }
  const draw = (items: unknown[], variant: string | null, actions: string) => {
    const component = sections[variant ? `EventsList:${variant}` : 'EventsList']!
    const locals = { backgold: { setup: null, preview: null, siteUrl: null, site, client: feed(items).client } } as unknown as App.Locals
    return container.renderToString(component, { props: { section: sectionOf(items, variant, { actions }) }, locals, request: new Request('https://pinevalleyliberty.org/') })
  }
  const hrefs = (html: string) => [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1]!)
  const LAYOUTS = [null, 'cards', 'agenda', 'calendar', 'compact', 'shifts', 'week', 'cohorts', 'map']

  it.each(LAYOUTS.flatMap((variant) => [[variant ?? 'list', variant, 'buttons'], [variant ?? 'list', variant, 'link']] as const))('%s links a shared event out and says whose it is (%s, %s)', async (_name, variant, actions) => {
    const html = await draw([own, shared], variant, actions)
    expect(hrefs(html)).toContain(SENDER)
    expect(hrefs(html)).toContain('/events/town-hall')
    expect(html).toContain('Shared by Travis &lt;County&gt; &amp; Friends')
    expect(html).not.toContain('/events/fall-picnic')
    expect(html).not.toContain('evt_shared')
  })

  it.each(LAYOUTS.map((variant) => [variant ?? 'list', variant] as const))("%s says nothing of sharing under the organization's own events", async (_name, variant) => {
    expect(await draw([own], variant, 'buttons')).not.toContain('event-shared-by">')
  })
})

describe('the reads of GET /events', () => {
  it('each ask for shared events', async () => {
    const { asked, client } = feed()
    const request = new Request('https://pinevalleyliberty.org/events')
    await eventsListing(client, request, { type: 'rally', limit: 5 })
    await tabsFor(client, request, sectionOf([own], 'agenda'), '/events')
    await monthEvents(client, request, now, null)
    await eventsCalendar(client, 'https://pinevalleyliberty.org', 'Events')
    expect(asked).toHaveLength(4)
    expect(asked.map((query) => query.shared)).toEqual(['1', '1', '1', '1'])
  })
})

describe('/events.ics', () => {
  it("names a shared event's own page as its address", async () => {
    const file = await eventsCalendar(feed().client, 'https://pinevalleyliberty.org', 'Events')
    expect(file).toContain('URL:https://pinevalleyliberty.org/events/town-hall\r\n')
    expect(file).toContain(`URL:${SENDER}\r\n`)
    expect(file).not.toContain('/events/fall-picnic')
  })
})
