import { describe, expect, it } from 'vitest'
import { GUEST_PARAM, carriesAnyQuery, isEventFrame, withEventQuery, withFrameGuest } from '../src/lib/donate-frame'

const FRAME = 'https://secure.backgold.com/embed/e/pine-valley/door-knock'

describe('an event frame’s share of the page’s address', () => {
  it('carries every name of the page’s query, as BackGold’s own event page does', () => {
    const frame = new URL(FRAME)
    withEventQuery(frame, new URLSearchParams('confirmed=1&ref=abc&utm_source=mailer&utm_id=fall&door=tok_walkin&tag=a&tag=b'))
    expect(frame.search).toBe('?confirmed=1&ref=abc&utm_source=mailer&utm_id=fall&door=tok_walkin&tag=a&tag=b')
  })

  it('leaves a name the frame’s address already carries as BackGold sent it, and drops a name with no value', () => {
    const frame = new URL(`${FRAME}?ref=backgold`)
    withEventQuery(frame, new URLSearchParams('ref=page&confirmed=&utm_source=mailer'))
    expect(frame.search).toBe('?ref=backgold&utm_source=mailer')
  })

  it('never copies a name the frame sets itself: the look, the layout, a petition’s text, or a package the page has not checked', () => {
    const frame = new URL(FRAME)
    withEventQuery(frame, new URLSearchParams('package=ett_not_this_event&layout=wide&look=000000&look_dark=000000&radius=0&font=x&skin=https://evil.example&text=full&confirmed=1'))
    expect(frame.search).toBe('?confirmed=1')
  })

  it('is the Event frame’s alone', () => {
    expect(isEventFrame('Event')).toBe(true)
    for (const type of ['Donate', 'FormBlock', 'Petition', 'Calendar']) expect(isEventFrame(type)).toBe(false)
  })

  it('says a page’s address carries a query only when a name has a value', () => {
    expect(carriesAnyQuery(new URLSearchParams(''))).toBe(false)
    expect(carriesAnyQuery(new URLSearchParams('confirmed='))).toBe(false)
    expect(carriesAnyQuery(new URLSearchParams('confirmed=1'))).toBe(true)
  })
})

describe('the guest an event’s frame names', () => {
  const guest = { iframe: FRAME, token: 'eyJvIjoib3JnXzEifQ.9f8e7d6c' }

  it('never takes a `guest` from the page’s address', () => {
    const frame = new URL(FRAME)
    withEventQuery(frame, new URLSearchParams('guest=forged&confirmed=1'))
    expect(frame.search).toBe('?confirmed=1')
  })

  it('carries the event read’s token as `guest`, set after the page’s query, so the page’s own can neither supply nor override it', () => {
    const frame = new URL(FRAME)
    withEventQuery(frame, new URLSearchParams('guest=forged&ref=mailer'))
    withFrameGuest(frame, FRAME, guest)
    expect(frame.searchParams.getAll(GUEST_PARAM)).toEqual([guest.token])
    expect(frame.searchParams.get('ref')).toBe('mailer')
  })

  it('adds nothing when the read named no guest', () => {
    for (const none of [null, undefined]) {
      const frame = new URL(FRAME)
      withEventQuery(frame, new URLSearchParams('guest=forged'))
      withFrameGuest(frame, FRAME, none)
      expect(frame.searchParams.has(GUEST_PARAM)).toBe(false)
    }
  })

  it('names the guest to the event’s own frame alone, never another event’s on the page', () => {
    const other = 'https://secure.backgold.com/embed/e/pine-valley/phone-bank'
    const frame = new URL(other)
    withFrameGuest(frame, other, guest)
    expect(frame.searchParams.has(GUEST_PARAM)).toBe(false)
  })

  it('is the name the event’s embed reads', () => {
    expect(GUEST_PARAM).toBe('guest')
  })
})
