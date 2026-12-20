import { describe, expect, it } from 'vitest'
import { carriesAnyQuery, isEventFrame, withEventQuery } from '../src/lib/donate-frame'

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
