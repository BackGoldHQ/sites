import { strict as assert } from 'node:assert'
import { describe, it } from 'node:test'
import { eventExample, eventsExample, pageExample } from '@backgold/contract/content-api-examples'
import { createClient } from './client.js'
import { memoryCache } from './cache.js'
import type { CacheStore, ClientOptions } from './contract.js'
import { GUEST_PASS_HEADER } from './index.js'

// A claimed guest pass on an event's read: X-BackGold-Guest-Pass on that one
// read of a first-party client, the store left alone, and never on a site
// key's client or any other read.

const PK = 'bg_site_pk_testPublishable0001'
const SITE = 'cd_8f2a'
const PASS = 'eyJvIjoib3JnXzEiLCJlIjoiZXZfMSJ9.0a1b2c3d'
const FRAME_GUEST = 'eyJvIjoib3JnXzEiLCJyIjoicnNfMSJ9.9f8e7d6c'

interface Call {
  path: string
  headers: Headers
}

function fakeApi() {
  const calls: Call[] = []
  const answer = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    const headers = new Headers(init?.headers)
    const path = url.pathname.replace(/^\/api\/content\/v1/, '')
    calls.push({ path: `${path}${url.search}`, headers })
    const pass = headers.get(GUEST_PASS_HEADER)
    const common: Record<string, string> = { 'X-Content-Version': '184' }
    if (pass !== null) common['Cache-Control'] = 'private, no-store'
    const json = (body: unknown, status = 200) => Response.json(body, { status, headers: common })
    if (path === '/site') return json({ site: { id: SITE }, version: 184 })
    if (path === '/pages/home') return json(pageExample)
    if (path === '/events') return json(eventsExample)
    if (path === '/events/liberty-dinner') return json({ ...eventExample, event: { ...eventExample.event, frame_guest: pass === PASS ? FRAME_GUEST : null } })
    return json({ error: 'Not found', code: 'NOT_FOUND' }, 404)
  }) as typeof globalThis.fetch
  return { calls, fetch: answer, callsTo: (path: string) => calls.filter((c) => c.path === path) }
}

function recordingStore() {
  const inner = memoryCache()
  const ops: string[] = []
  const store: CacheStore = {
    get: (key) => (ops.push(`get ${key}`), inner.get(key)),
    set: (key, value, ttl) => (ops.push(`set ${key}`), inner.set(key, value, ttl)),
    delete: (key) => (ops.push(`delete ${key}`), inner.delete(key)),
    clear: () => (ops.push('clear'), inner.clear()),
  }
  return { store, ops }
}

function setup(opts: Partial<ClientOptions> = {}) {
  const api = fakeApi()
  const rec = recordingStore()
  const client = createClient({ firstParty: { siteId: SITE }, fetch: api.fetch, cache: rec.store, ...opts } as ClientOptions)
  return { api, rec, client }
}

describe('a guest’s event read', () => {
  it('sends the pass as X-BackGold-Guest-Pass on the event’s read, answers its frame_guest, and never reads or writes the store', async () => {
    const { api, rec, client } = setup()
    const answer = await client.event('liberty-dinner', { guestPass: PASS })
    assert.equal(answer?.event.frame_guest, FRAME_GUEST)
    assert.deepEqual(rec.ops, [])
    const call = api.callsTo('/events/liberty-dinner')[0]!
    assert.equal(call.headers.get(GUEST_PASS_HEADER), PASS)
    assert.equal(call.headers.get('X-BackGold-Site'), SITE)
    assert.equal(call.headers.has('If-None-Match'), false)
  })

  it('sends it on no other read, and the same event read with no pass is the shared, stored one', async () => {
    const { api, rec, client } = setup()
    await client.event('liberty-dinner', { guestPass: PASS })
    await client.events()
    await client.page('home')
    await client.site()
    const plain = await client.event('liberty-dinner')
    assert.equal(plain?.event.frame_guest, null)
    await client.event('liberty-dinner')
    // Stored once, then answered from the store: the guest's read took no part.
    assert.equal(api.callsTo('/events/liberty-dinner').length, 2)
    assert.ok(rec.ops.some((op) => op.startsWith('set ') && op.endsWith(':/events/liberty-dinner?')))
    for (const call of api.calls) {
      if (call === api.callsTo('/events/liberty-dinner')[0]) continue
      assert.equal(call.headers.has(GUEST_PASS_HEADER), false, call.path)
    }
  })

  it('never answers a guest from the shared copy', async () => {
    const { api, client } = setup()
    await client.event('liberty-dinner')
    const answer = await client.event('liberty-dinner', { guestPass: PASS })
    assert.equal(answer?.event.frame_guest, FRAME_GUEST)
    assert.equal(api.callsTo('/events/liberty-dinner').length, 2)
  })

  it('a site key’s client never sends it: the read is the shared one', async () => {
    const { api, client } = setup({ firstParty: undefined, key: PK })
    const answer = await client.event('liberty-dinner', { guestPass: PASS })
    assert.equal(answer?.event.frame_guest, null)
    for (const call of api.calls) assert.equal(call.headers.has(GUEST_PASS_HEADER), false, call.path)
  })

  it('refuses a pass a header cannot carry, without naming it, before any request', async () => {
    const { api, client } = setup()
    for (const bad of ['', 'has space', 'line\nbreak', 'x'.repeat(4097)]) {
      await assert.rejects(client.event('liberty-dinner', { guestPass: bad }), (error: Error) => error instanceof TypeError && !error.message.includes(bad || '\u0000'))
    }
    assert.equal(api.calls.length, 0)
  })

  it('is null with no request made for the slug `live`, pass or not', async () => {
    const { api, client } = setup()
    assert.equal(await client.event('live', { guestPass: PASS }), null)
    assert.equal(api.calls.length, 0)
  })
})
