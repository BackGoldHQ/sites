// components/sections/Booking/types.ts: the meeting types a Booking section draws, and the one whose open times it shows.
import { describe, expect, it } from 'vitest'
import { meetingTypesOf, openTimesOf } from '../src/components/sections/Booking/types'

const row = (slug: string, extra = {}) => ({ name: `Call ${slug}`, slug, duration_minutes: 30, location_kind: 'phone', price_cents: null, url: `https://app.backgold.com/book/pine-valley/${slug}`, ...extra })
const section = (items: unknown[], open_times_type?: string | null) => ({ copy: {}, data: { source: 'booking', items, open_times_type } }) as never

describe('openTimesOf', () => {
  const shown = (s: never) => openTimesOf(s, meetingTypesOf(s))

  it('is the drawn type the section names', () => {
    expect(shown(section([row('intro'), row('strategy')], 'strategy'))).toMatchObject({ slug: 'strategy', name: 'Call strategy', meta: '30 min · Phone call' })
  })

  it('is null when the section names none, on an answer older than the field, and with no data', () => {
    expect(shown(section([row('intro')], null))).toBeNull()
    expect(shown(section([row('intro')]))).toBeNull()
    expect(shown({ copy: {} } as never)).toBeNull()
  })

  it('is null for a type the section does not draw', () => {
    expect(shown(section([row('intro')], 'gone'))).toBeNull()
    expect(shown(section([row('intro', { url: 'javascript:alert(1)' })], 'intro'))).toBeNull()
  })
})
