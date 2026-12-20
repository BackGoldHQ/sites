import { describe, expect, it } from 'vitest'
import type { BackgoldContent, EventsListRow } from '@backgold/content'
import { doorsLabel, eventPage } from '../src/lib/events'
import { liveNextOf } from '../src/lib/live-next'

const NOW = Date.parse('2026-10-01T12:00:00.000Z')

const row = (over: Partial<EventsListRow> & Record<string, unknown> = {}): EventsListRow =>
  ({
    id: 'evt_1',
    title: 'Budget night',
    starts_at: '2026-10-08T23:00:00.000Z',
    ends_at: '2026-10-09T01:00:00.000Z',
    timezone: 'America/Chicago',
    location: 'Main Street Library',
    is_virtual: false,
    type: 'meeting',
    registration_closed: false,
    url: 'https://events.example.org/budget-night',
    sells_tickets: false,
    tickets_url: null,
    lat: null,
    lng: null,
    live_on: true,
    doors_at: '2026-10-08T22:30:00.000Z',
    host_name: 'Pine Valley Civic League',
    ...over,
  }) as EventsListRow

describe('the doors time', () => {
  it('is "Doors open at <time>" on the event’s own clock', () => {
    expect(doorsLabel('2026-10-08T22:30:00.000Z', 'America/Chicago')).toBe('Doors open at 5:30 PM')
  })

  it('is nothing without a doors time, or one that does not parse', () => {
    expect(doorsLabel(null, 'America/Chicago')).toBeNull()
    expect(doorsLabel('soon', 'America/Chicago')).toBeNull()
  })
})

describe('an event read’s live facts', () => {
  const clientAnswering = (event: Record<string, unknown>) =>
    ({
      event: async () => ({
        event: {
          id: 'evt_1',
          slug: 'budget-night',
          title: 'Budget night',
          starts_at: '2026-10-08T23:00:00.000Z',
          embed: { iframe: 'https://secure.backgold.com/embed/e/pine-valley/budget-night', script: 'https://secure.backgold.com/embed.js' },
          ...event,
        },
        areas: {},
      }),
    }) as unknown as BackgoldContent

  it('reads live_on, doors_at and host_name', async () => {
    const found = await eventPage(clientAnswering({ live_on: true, doors_at: '2026-10-08T22:30:00.000Z', host_name: 'Pine Valley Civic League' }), '/events/budget-night')
    expect(found?.event).toMatchObject({ live_on: true, doors_at: '2026-10-08T22:30:00.000Z', host_name: 'Pine Valley Civic League' })
  })

  it('reads an older api’s answer, which names none of them, as Live off and nothing named', async () => {
    const found = await eventPage(clientAnswering({}), '/events/budget-night')
    expect(found?.event).toMatchObject({ live_on: false, doors_at: null, host_name: null })
  })
})

describe('the next event with Live on, for /live', () => {
  it('names the soonest upcoming one: when it starts, the doors, the host and its page on the site', () => {
    const later = row({ id: 'evt_2', title: 'Winter potluck', starts_at: '2026-12-01T00:30:00.000Z', url: 'https://events.example.org/winter-potluck' })
    expect(liveNextOf([later, row()], NOW, null)).toEqual({
      title: 'Budget night',
      startsAt: '2026-10-08T23:00:00.000Z',
      when: 'Thursday, October 8, 2026 at 6:00 PM Central Time',
      doors: 'Doors open at 5:30 PM',
      host: 'Pine Valley Civic League',
      href: '/events/budget-night',
      registering: true,
    })
  })

  it('says nothing of doors or a host the event does not name', () => {
    expect(liveNextOf([row({ doors_at: null, host_name: null })], NOW, null)).toMatchObject({ doors: null, host: null })
  })

  it('is nothing without an event with Live on, or with only an older api’s rows', () => {
    expect(liveNextOf([row({ live_on: false })], NOW, null)).toBeNull()
    const older = row()
    for (const key of ['live_on', 'doors_at', 'host_name']) delete (older as unknown as Record<string, unknown>)[key]
    expect(liveNextOf([older], NOW, null)).toBeNull()
    expect(liveNextOf([], NOW, null)).toBeNull()
    expect(liveNextOf(null, NOW, null)).toBeNull()
  })

  it('never announces an event that has started or ended', () => {
    expect(liveNextOf([row()], Date.parse('2026-10-08T23:00:00.000Z'), null)).toBeNull()
    expect(liveNextOf([row()], Date.parse('2026-10-09T02:00:00.000Z'), null)).toBeNull()
    const started = row({ starts_at: '2026-09-30T23:00:00.000Z', ends_at: '2026-10-02T01:00:00.000Z' })
    expect(liveNextOf([started, row()], NOW, null)?.title).toBe('Budget night')
  })

  it('links a convention site’s own event to the site’s home, and says See the event once registration closes', () => {
    expect(liveNextOf([row()], NOW, 'budget-night')?.href).toBe('/')
    expect(liveNextOf([row({ registration_closed: true })], NOW, null)?.registering).toBe(false)
  })
})
