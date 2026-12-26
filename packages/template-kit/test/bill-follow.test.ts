// lib/bill-follow.ts: what the Follow card's script posts, and the line each answer gets.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { billFollowBody, billFollowOutcome, billFollowingLine, initBillFollow } from '../src/lib/bill-follow'

/** The bot check's gate as the card's script uses it: `held` is the token the next submit gets. */
const gate = vi.hoisted(() => ({ held: 'tok_1', mounted: [] as { challengeUrl: unknown; action: string }[], resets: 0, destroyed: 0 }))
vi.mock('@backgold/astro/turnstile', () => ({
  mountTurnstile: (_slot: unknown, options: { challengeUrl: unknown; action: string }) => {
    if (!options.challengeUrl) return null
    gate.mounted.push(options)
    return { token: () => Promise.resolve(gate.held), reset: () => void gate.resets++, destroy: () => void gate.destroyed++ }
  },
}))

describe('billFollowOutcome', () => {
  it('reads a 201 as following, whatever the body', () => {
    expect(billFollowOutcome(201, { ok: true })).toEqual({ kind: 'following' })
    expect(billFollowOutcome(201, null)).toEqual({ kind: 'following' })
  })

  it('says an address takes no mail when the api says so, and asks to try again for anything else', () => {
    expect(billFollowOutcome(400, { code: 'EMAIL_UNDELIVERABLE' })).toEqual({ kind: 'error', message: 'That address does not take mail. Check it and try again.' })
    const again = { kind: 'error', message: 'That did not go through. Try again in a moment.' }
    expect(billFollowOutcome(400, { code: 'VALIDATION_ERROR' })).toEqual(again)
    expect(billFollowOutcome(403, { code: 'TURNSTILE_FAILED' })).toEqual(again)
    expect(billFollowOutcome(404, { code: 'NOT_FOUND' })).toEqual(again)
    expect(billFollowOutcome(200, { ok: true })).toEqual(again)
    expect(billFollowOutcome(502, 'Bad gateway')).toEqual(again)
    expect(billFollowOutcome(0, null)).toEqual(again)
  })

  it('names the address in the line a follow gets', () => {
    expect(billFollowingLine('pat@example.com')).toBe('You are following this bill. We sent a note to pat@example.com so you know it worked.')
  })
})

describe('billFollowBody', () => {
  it('carries the slug and the address, and the honeypot only when something filled it', () => {
    expect(billFollowBody('88-hb-41', 'pat@example.com', '', '')).toEqual({ slug: '88-hb-41', email: 'pat@example.com' })
    expect(billFollowBody('88-hb-41', 'pat@example.com', 'https://spam.example', '')).toEqual({ slug: '88-hb-41', email: 'pat@example.com', website: 'https://spam.example' })
  })

  it("carries the bot check's token as turnstile_token only when there is one", () => {
    expect(billFollowBody('88-hb-41', 'pat@example.com', '', 'tok_1')).toEqual({ slug: '88-hb-41', email: 'pat@example.com', turnstile_token: 'tok_1' })
    expect(Object.keys(billFollowBody('88-hb-41', 'pat@example.com', '', ''))).toEqual(['slug', 'email'])
  })
})

/** A stand-in for one element: the few members the card's script touches. */
function part(attributes: Record<string, string> = {}) {
  const listeners: Record<string, (event: { preventDefault(): void }) => void> = {}
  const self = {
    attributes: { ...attributes },
    parts: {} as Record<string, unknown>,
    value: '',
    textContent: '',
    disabled: false,
    hidden: false,
    removed: false,
    focused: 0,
    getAttribute: (name: string) => self.attributes[name] ?? null,
    setAttribute: (name: string, value: string) => void (self.attributes[name] = value),
    removeAttribute: (name: string) => void delete self.attributes[name],
    querySelector: (selector: string) => self.parts[selector] ?? null,
    addEventListener: (type: string, listener: (event: { preventDefault(): void }) => void) => void (listeners[type] = listener),
    focus: () => void self.focused++,
    remove: () => void (self.removed = true),
    submit: () => listeners.submit?.({ preventDefault: () => {} }),
  }
  return self
}

/** The Follow card as its script finds it; `challenge` is the bot check page it names, when the api runs a check. */
function card(challenge?: string) {
  const email = part()
  const website = part()
  const submit = part()
  const status = part()
  const form = part()
  form.parts = { '[name="email"]': email, '[name="website"]': website, '[data-bill-follow-submit]': submit, '[data-bill-follow-msg]': status, '[data-bill-follow-gate]': part() }
  const done = part()
  done.hidden = true
  const root = part({ 'data-post': '/api/public/bills/org_1/follow', 'data-slug': '88-hb-41', ...(challenge ? { 'data-challenge': challenge } : {}) })
  root.parts = { '[data-bill-follow-form]': form, '[data-bill-follow-done]': done }
  initBillFollow(root as unknown as Element)
  return { email, website, submit, status, form, done }
}

/** `fetch` answering every request the same way; `calls` is what was asked. */
function answering(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = []
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return Promise.resolve({ status, json: () => (body === undefined ? Promise.reject(new Error('not JSON')) : Promise.resolve(body)) })
  })
  return calls
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('initBillFollow', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('posts the slug and the trimmed address as JSON, then takes the form away and names the address', async () => {
    const calls = answering(201, { ok: true })
    const at = card()
    at.email.value = '  pat@example.com '
    at.form.submit()
    expect(at.submit.disabled).toBe(true)
    await settled()
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toBe('/api/public/bills/org_1/follow')
    expect(calls[0]!.init.method).toBe('POST')
    expect((calls[0]!.init.headers as Record<string, string>)['Content-Type']).toBe('application/json')
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ slug: '88-hb-41', email: 'pat@example.com' })
    expect(at.form.removed).toBe(true)
    expect(at.done.hidden).toBe(false)
    expect(at.done.textContent).toBe('You are following this bill. We sent a note to pat@example.com so you know it worked.')
    expect(at.done.focused).toBe(1)
  })

  it('sends the honeypot when something filled it', async () => {
    const calls = answering(201, { ok: true })
    const at = card()
    at.email.value = 'bot@example.com'
    at.website.value = 'https://spam.example'
    at.form.submit()
    await settled()
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ slug: '88-hb-41', email: 'bot@example.com', website: 'https://spam.example' })
  })

  it('says an address takes no mail, keeps the form and gives the button back', async () => {
    answering(400, { error: 'That address cannot receive mail', code: 'EMAIL_UNDELIVERABLE' })
    const at = card()
    at.email.value = 'pat@no-mail.example'
    at.form.submit()
    await settled()
    expect(at.status.textContent).toBe('That address does not take mail. Check it and try again.')
    expect(at.status.attributes['data-tone']).toBe('error')
    expect(at.submit.disabled).toBe(false)
    expect(at.form.removed).toBe(false)
    expect(at.done.hidden).toBe(true)
  })

  it('asks to try again for any other answer, one that is not JSON, and a request that fails', async () => {
    for (const fail of [() => answering(404, { code: 'NOT_FOUND' }), () => answering(502, undefined), () => vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')))]) {
      fail()
      const at = card()
      at.email.value = 'pat@example.com'
      at.form.submit()
      await settled()
      expect(at.status.textContent).toBe('That did not go through. Try again in a moment.')
      expect(at.submit.disabled).toBe(false)
      expect(at.form.removed).toBe(false)
    }
  })

  it('asks for an address and sends nothing when the field is blank', async () => {
    const calls = answering(201, { ok: true })
    const at = card()
    at.email.value = '   '
    at.form.submit()
    await settled()
    expect(calls).toHaveLength(0)
    expect(at.status.textContent).toBe('Type your email address.')
    expect(at.email.attributes['aria-invalid']).toBe('true')
    expect(at.email.focused).toBe(1)
  })
})

describe('initBillFollow with a bot check', () => {
  const CHALLENGE = 'https://api.backgold.com/embed/challenge'
  afterEach(() => {
    vi.unstubAllGlobals()
    Object.assign(gate, { held: 'tok_1', mounted: [], resets: 0, destroyed: 0 })
  })

  it("frames the card's check page for the follow route's action, and frames nothing for a card that names none", () => {
    card(CHALLENGE)
    expect(gate.mounted).toEqual([{ challengeUrl: CHALLENGE, action: 'bill_follow' }])
    gate.mounted = []
    card()
    expect(gate.mounted).toEqual([])
  })

  it('sends the token with the follow, and is done with the check once the address is following', async () => {
    const calls = answering(201, { ok: true })
    const at = card(CHALLENGE)
    at.email.value = 'pat@example.com'
    at.form.submit()
    await settled()
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ slug: '88-hb-41', email: 'pat@example.com', turnstile_token: 'tok_1' })
    expect(at.form.removed).toBe(true)
    expect(gate.destroyed).toBe(1)
    expect(gate.resets).toBe(0)
  })

  it('asks for a fresh token after a refused follow, and sends that one on the next try', async () => {
    let calls = answering(403, { error: 'Bot verification failed', code: 'TURNSTILE_FAILED' })
    const at = card(CHALLENGE)
    at.email.value = 'pat@example.com'
    at.form.submit()
    await settled()
    expect(JSON.parse(calls[0]!.init.body as string).turnstile_token).toBe('tok_1')
    expect(at.status.textContent).toBe('That did not go through. Try again in a moment.')
    expect(gate.resets).toBe(1)
    expect(at.submit.disabled).toBe(false)
    gate.held = 'tok_2'
    calls = answering(201, { ok: true })
    at.form.submit()
    await settled()
    expect(JSON.parse(calls[0]!.init.body as string).turnstile_token).toBe('tok_2')
    expect(at.form.removed).toBe(true)
  })

  it('sends without a token when the check gives none', async () => {
    gate.held = ''
    const calls = answering(403, { error: 'Bot verification required', code: 'TURNSTILE_FAILED' })
    const at = card(CHALLENGE)
    at.email.value = 'pat@example.com'
    at.form.submit()
    await settled()
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ slug: '88-hb-41', email: 'pat@example.com' })
    expect(at.status.textContent).toBe('That did not go through. Try again in a moment.')
  })
})
