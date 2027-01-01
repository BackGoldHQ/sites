// The next board meeting the archive points forward to: the organization's
// own, never one a connected organization shares.
import type { BackgoldContent, EventsOptions } from '@backgold/content'
import { describe, expect, it } from 'vitest'
import { nextBoardMeeting } from '../src/lib/next-meeting'

const shared = { title: 'Travis County board meeting', type: 'hearing', starts_at: '2027-01-05T18:00:00.000Z', timezone: 'America/Chicago', url: 'https://events.travis.example/board', shared_by: 'Travis County Party' }
const own = { title: 'January board meeting', type: null, starts_at: '2027-01-20T01:00:00.000Z', timezone: 'America/Chicago', url: 'https://unlabeled.example/events/january-board' }

/** A client whose GET /events answers `rows`, and what it was asked. */
function feed(rows: object[]) {
  const asked: (EventsOptions | undefined)[] = []
  const client = { events: async (opts?: EventsOptions) => (asked.push(opts), { events: rows, types: [], next_cursor: null }) } as unknown as BackgoldContent
  return { asked, client }
}

describe('nextBoardMeeting', () => {
  it("is the organization's own meeting, past an earlier one another organization shares", async () => {
    expect(await nextBoardMeeting(feed([shared, own]).client)).toEqual({ date: 'Jan 19, 2027', href: '/events/january-board' })
  })

  it('is none when only another organization has one', async () => {
    expect(await nextBoardMeeting(feed([shared]).client)).toBeNull()
  })

  it('leaves shared events out of the read, whatever the site asks for elsewhere', async () => {
    const { asked, client } = feed([own])
    await nextBoardMeeting(client)
    expect(asked).toEqual([{ limit: 50, sharedEvents: false }])
  })
})
