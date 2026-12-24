// src/turnstile.ts: the messages a challenge page may send, the address framed, the token a submit waits for, and the frame's wiring.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TURNSTILE_WAIT_MS, mountTurnstile, parseTurnstileMessage, turnstileFrameSrc, turnstileTokens } from '../src/turnstile.js'

describe('parseTurnstileMessage', () => {
  it('reads the four messages the challenge page sends', () => {
    expect(parseTurnstileMessage({ type: 'gg:turnstile:token', token: 'tok_1' })).toEqual({ type: 'token', token: 'tok_1' })
    expect(parseTurnstileMessage({ type: 'gg:turnstile:expired' })).toEqual({ type: 'expired' })
    expect(parseTurnstileMessage({ type: 'gg:turnstile:error' })).toEqual({ type: 'error' })
    expect(parseTurnstileMessage({ type: 'gg:turnstile:size', height: 65 })).toEqual({ type: 'size', height: 65 })
  })

  it('ignores anything else: another type, a token that is not a string, a height that is not a size', () => {
    for (const data of [null, undefined, 'gg:turnstile:token', 7, [], {}, { type: 'gg:turnstile:reset' }, { type: 'token', token: 'x' }, { type: 'gg:turnstile:token' }, { type: 'gg:turnstile:token', token: 5 }, { type: 'gg:turnstile:token', token: '' }, { type: 'gg:turnstile:size' }, { type: 'gg:turnstile:size', height: '65' }, { type: 'gg:turnstile:size', height: -1 }, { type: 'gg:turnstile:size', height: Infinity }]) {
      expect(parseTurnstileMessage(data), JSON.stringify(data)).toBeNull()
    }
  })
})

describe('turnstileFrameSrc', () => {
  it('frames the challenge page with the action, the theme and the page’s own origin as its whole query', () => {
    expect(turnstileFrameSrc('https://api.backgold.com/embed/challenge', { action: 'bill_follow', theme: 'dark', origin: 'https://lpoh.backgold.dev' })).toBe(
      'https://api.backgold.com/embed/challenge?action=bill_follow&theme=dark&origin=https%3A%2F%2Flpoh.backgold.dev',
    )
    expect(turnstileFrameSrc('http://127.0.0.1:8787/embed/challenge?action=donate&x=1#top', { action: 'bill_follow', theme: 'light', origin: 'http://127.0.0.1:4321' })).toBe(
      'http://127.0.0.1:8787/embed/challenge?action=bill_follow&theme=light&origin=http%3A%2F%2F127.0.0.1%3A4321',
    )
  })

  it('is null for an address that is not absolute http(s)', () => {
    for (const address of ['', '/embed/challenge', 'javascript:alert(1)', 'data:text/html,x', 'not a url']) {
      expect(turnstileFrameSrc(address, { action: 'bill_follow', theme: 'light', origin: 'https://site.example' }), address).toBeNull()
    }
  })
})

describe('turnstileTokens', () => {
  afterEach(() => vi.useRealTimers())

  it('gives the token held at once, and the next one to arrive to whoever waits', async () => {
    const tokens = turnstileTokens()
    const waited = tokens.token()
    tokens.accept({ type: 'token', token: 'tok_1' })
    expect(await waited).toBe('tok_1')
    expect(await tokens.token()).toBe('tok_1')
  })

  it('waits for the replacement of a token that expired', async () => {
    const tokens = turnstileTokens()
    tokens.accept({ type: 'token', token: 'tok_1' })
    tokens.accept({ type: 'expired' })
    const waited = tokens.token()
    tokens.accept({ type: 'token', token: 'tok_2' })
    expect(await waited).toBe('tok_2')
  })

  it('goes without a token once the wait is over', async () => {
    vi.useFakeTimers()
    const tokens = turnstileTokens()
    let got: string | null = null
    void tokens.token().then((token) => (got = token))
    await vi.advanceTimersByTimeAsync(TURNSTILE_WAIT_MS - 1)
    expect(got).toBeNull()
    await vi.advanceTimersByTimeAsync(1)
    expect(got).toBe('')
  })

  it('answers no token at once after the check failed, until a token arrives or the gate is reset', async () => {
    vi.useFakeTimers()
    const tokens = turnstileTokens()
    const waited = tokens.token()
    tokens.accept({ type: 'error' })
    expect(await waited).toBe('')
    expect(await tokens.token()).toBe('')
    tokens.reset()
    let got: string | null = null
    void tokens.token().then((token) => (got = token))
    await vi.advanceTimersByTimeAsync(100)
    expect(got).toBeNull()
    tokens.accept({ type: 'token', token: 'tok_3' })
    await vi.advanceTimersByTimeAsync(0)
    expect(got).toBe('tok_3')
  })

  it('forgets a spent token on reset', async () => {
    vi.useFakeTimers()
    const tokens = turnstileTokens(50)
    tokens.accept({ type: 'token', token: 'tok_1' })
    tokens.reset()
    let got: string | null = null
    void tokens.token().then((token) => (got = token))
    await vi.advanceTimersByTimeAsync(50)
    expect(got).toBe('')
  })
})

/** A stand-in page: one slot, the frame the mount adds to it, and the window's message listeners. */
function page(origin = 'https://site.example') {
  const listeners = new Set<(event: unknown) => void>()
  const posted: { message: unknown; target: string }[] = []
  const frameWindow = { postMessage: (message: unknown, target: string) => void posted.push({ message, target }) }
  const frames: { title: string; src: string; style: { height: string }; attributes: Record<string, string>; contentWindow: typeof frameWindow; removed: boolean }[] = []
  const view = {
    location: { origin },
    getComputedStyle: () => ({ backgroundColor: 'rgb(255, 255, 255)' }),
    addEventListener: (_type: string, listener: (event: unknown) => void) => void listeners.add(listener),
    removeEventListener: (_type: string, listener: (event: unknown) => void) => void listeners.delete(listener),
  }
  const doc = {
    defaultView: view,
    createElement: () => {
      const frame = { title: '', src: '', style: { height: '' }, attributes: {} as Record<string, string>, contentWindow: frameWindow, removed: false, setAttribute: (name: string, value: string) => void (frame.attributes[name] = value), remove: () => void (frame.removed = true) }
      frames.push(frame)
      return frame
    },
  }
  const marks = new Set<string>()
  const slot = { ownerDocument: doc, parentElement: null, appendChild: () => {}, toggleAttribute: (name: string, on: boolean) => void (on ? marks.add(name) : marks.delete(name)) }
  const say = (event: { origin: string; source: unknown; data: unknown }) => {
    for (const listener of listeners) listener(event)
  }
  return { slot: slot as unknown as HTMLElement, frames, frameWindow, posted, listeners, marks, say }
}

describe('mountTurnstile', () => {
  it('adds nothing and returns null with no challenge address, or one that is not http(s)', () => {
    for (const challengeUrl of [null, undefined, '', '  ', '/embed/challenge', 'javascript:alert(1)']) {
      const at = page()
      expect(mountTurnstile(at.slot, { challengeUrl, action: 'bill_follow' })).toBeNull()
      expect(at.frames).toHaveLength(0)
      expect(at.listeners.size).toBe(0)
    }
  })

  it('frames the challenge page, titled, with no height until the page reports one, and marks the slot while it has one', () => {
    const at = page()
    mountTurnstile(at.slot, { challengeUrl: 'https://api.backgold.com/embed/challenge', action: 'bill_follow' })
    expect(at.frames).toHaveLength(1)
    expect(at.frames[0]!.src).toBe('https://api.backgold.com/embed/challenge?action=bill_follow&theme=light&origin=https%3A%2F%2Fsite.example')
    expect(at.frames[0]!.title).toBe('Verification')
    expect(at.frames[0]!.attributes.style).toContain('height:0')
    at.say({ origin: 'https://api.backgold.com', source: at.frameWindow, data: { type: 'gg:turnstile:size', height: 65 } })
    expect(at.frames[0]!.style.height).toBe('65px')
    expect([...at.marks]).toEqual(['data-turnstile-shown'])
    at.say({ origin: 'https://api.backgold.com', source: at.frameWindow, data: { type: 'gg:turnstile:size', height: 0 } })
    expect(at.frames[0]!.style.height).toBe('0px')
    expect(at.marks.size).toBe(0)
  })

  it('takes a token only from the challenge page’s origin and from its own frame', async () => {
    vi.useFakeTimers()
    const at = page()
    const gate = mountTurnstile(at.slot, { challengeUrl: 'https://api.backgold.com/embed/challenge', action: 'bill_follow' })!
    let got: string | null = null
    void gate.token().then((token) => (got = token))
    at.say({ origin: 'https://evil.example', source: at.frameWindow, data: { type: 'gg:turnstile:token', token: 'forged_origin' } })
    at.say({ origin: 'https://api.backgold.com', source: {}, data: { type: 'gg:turnstile:token', token: 'forged_source' } })
    at.say({ origin: 'https://api.backgold.com', source: at.frameWindow, data: { type: 'something else' } })
    await vi.advanceTimersByTimeAsync(10)
    expect(got).toBeNull()
    at.say({ origin: 'https://api.backgold.com', source: at.frameWindow, data: { type: 'gg:turnstile:token', token: 'tok_real' } })
    await vi.advanceTimersByTimeAsync(0)
    expect(got).toBe('tok_real')
    vi.useRealTimers()
  })

  it('on reset drops the token and asks the frame for another, addressed to the challenge page’s origin', async () => {
    vi.useFakeTimers()
    const at = page()
    const gate = mountTurnstile(at.slot, { challengeUrl: 'https://api.backgold.com/embed/challenge', action: 'bill_follow' })!
    at.say({ origin: 'https://api.backgold.com', source: at.frameWindow, data: { type: 'gg:turnstile:token', token: 'tok_1' } })
    expect(await gate.token()).toBe('tok_1')
    gate.reset()
    expect(at.posted).toEqual([{ message: { type: 'gg:turnstile:reset' }, target: 'https://api.backgold.com' }])
    let got: string | null = null
    void gate.token().then((token) => (got = token))
    await vi.advanceTimersByTimeAsync(10)
    expect(got).toBeNull()
    at.say({ origin: 'https://api.backgold.com', source: at.frameWindow, data: { type: 'gg:turnstile:token', token: 'tok_2' } })
    await vi.advanceTimersByTimeAsync(0)
    expect(got).toBe('tok_2')
    vi.useRealTimers()
  })

  it('on destroy takes the frame out and stops listening', () => {
    const at = page()
    const gate = mountTurnstile(at.slot, { challengeUrl: 'https://api.backgold.com/embed/challenge', action: 'bill_follow' })!
    expect(at.listeners.size).toBe(1)
    gate.destroy()
    expect(at.frames[0]!.removed).toBe(true)
    expect(at.listeners.size).toBe(0)
  })
})
