// The doors: which addresses they are and what is read for each (lib/doors.ts),
// and each one's page (components/DoorPage.astro), which types no words.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { carriesToken } from '@backgold/astro/server'
import type { BackgoldContent } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import type { SurfaceResponse } from '#contract/content-api'
import { completeInfoSurfaceExample, policySurfaceExample, runApplicationSurfaceExample, runSurfaceExample, volunteerCancelSurfaceExample } from '#contract/content-api-examples'
import DoorPage from '../src/components/DoorPage.astro'
import { doorRouteOf, openDoor, type Door, type DoorRoute } from '../src/lib/doors'

describe('doorRouteOf', () => {
  it('knows the six addresses, a trailing slash aside', () => {
    expect(['/run', '/run/', '/privacy', '/sms-terms'].map(doorRouteOf)).toEqual([
      { kind: 'run' },
      { kind: 'run' },
      { kind: 'policy', policy: 'privacy' },
      { kind: 'policy', policy: 'sms-terms' },
    ])
    expect(doorRouteOf('/run/tok_1')).toEqual({ kind: 'application', token: 'tok_1' })
    expect(doorRouteOf('/complete-info/tok_1/')).toEqual({ kind: 'complete-info', token: 'tok_1' })
    expect(doorRouteOf('/volunteer/cancel/a%20b')).toEqual({ kind: 'volunteer-cancel', token: 'a b' })
  })

  it("names a token at exactly the addresses the package keeps out of analytics and the kit out of search", () => {
    for (const path of ['/run', '/privacy', '/sms-terms', '/run/t', '/run/t/', '/complete-info/t', '/volunteer/cancel/t', '/volunteer/t', '/run/a/b']) {
      const route = doorRouteOf(path)
      expect(carriesToken(path), path).toBe(route !== null && 'token' in route)
    }
  })

  it('knows no other: a deeper path, a door with no token, one that does not decode', () => {
    for (const path of ['/', '/running', '/run/a/b', '/privacy/a', '/complete-info', '/volunteer/cancel', '/volunteer/tok_1', '/run/%E0%A4%A']) expect(doorRouteOf(path), path).toBeNull()
  })
})

/** A client whose every surface read answers `answer`, and what was asked of it. */
function surfaces(answer: unknown) {
  const asked: unknown[][] = []
  const read = (name: string) => async (...args: unknown[]) => (asked.push([name, ...args]), answer)
  const names = ['runSurface', 'runApplicationSurface', 'policySurface', 'completeInfoSurface', 'volunteerCancelSurface']
  return { asked, client: Object.fromEntries(names.map((name) => [name, read(name)])) as unknown as BackgoldContent }
}

describe('openDoor', () => {
  it('reads the surface each address is, a cancel told whether it was just sent', async () => {
    const { asked, client } = surfaces(runSurfaceExample)
    for (const path of ['/run', '/run/t', '/sms-terms', '/complete-info/t']) await openDoor(client, doorRouteOf(path)!, false)
    for (const done of [true, false]) await openDoor(client, doorRouteOf('/volunteer/cancel/t')!, done)
    expect(asked).toEqual([
      ['runSurface'],
      ['runApplicationSurface', 't'],
      ['policySurface', 'sms-terms'],
      ['completeInfoSurface', 't'],
      ['volunteerCancelSurface', 't', { done: true }],
      ['volunteerCancelSurface', 't', { done: false }],
    ])
  })

  it('is null where the api answers no surface', async () => {
    expect(await openDoor(surfaces(null).client, { kind: 'run' }, false)).toBeNull()
  })

  it('is dead in the states of a link that opens nothing, and in no other', async () => {
    const deadIn = async (kind: Exclude<DoorRoute['kind'], 'run' | 'policy'>, state: string) => (await openDoor(surfaces({ ...runApplicationSurfaceExample, state }).client, { kind, token: 't' }, false))!.dead
    expect([await deadIn('application', 'invalid'), await deadIn('complete-info', 'inactive'), await deadIn('volunteer-cancel', 'invalid')]).toEqual([true, true, true])
    for (const state of ['open', 'closed', 'submitted', 'done', 'cancelled']) expect(await deadIn('application', state), state).toBe(false)
    expect((await openDoor(surfaces(policySurfaceExample).client, { kind: 'policy', policy: 'privacy' }, false))!.dead).toBe(false)
  })
})

describe('DoorPage', () => {
  let container: AstroContainer
  beforeAll(async () => {
    container = await AstroContainer.create()
  })
  const locals = { backgold: { setup: null, preview: null, siteUrl: null, site: { brand: null, theme: null, style: null } }, template: {} } as unknown as App.Locals
  const draw = (kind: Door['kind'], surface: Door['surface']) =>
    container.renderToString(DoorPage, { props: { door: { kind, dead: false, surface } }, locals, request: new Request('https://pinevalleyliberty.org/run') })
  /** The words a page shows: no style, script or tag. */
  const words = (html: string) => html.replace(/<(style|script)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

  it.each<[Door['kind'], SurfaceResponse<string>]>([
    ['run', runSurfaceExample],
    ['complete-info', completeInfoSurfaceExample],
    ['volunteer-cancel', volunteerCancelSurfaceExample],
  ])('places the module of %s as it came, adding no words', async (kind, surface) => {
    const html = await draw(kind, surface)
    expect(html).toContain(surface.module!.html)
    expect(words(html)).toBe(words(surface.module!.html))
    expect(html).not.toContain('<iframe')
  })

  it("sets a notice as the page's heading and a line, as text", async () => {
    const html = await draw('application', runApplicationSurfaceExample)
    const { heading, body } = runApplicationSurfaceExample.notice!
    expect(html).toMatch(/<h1[^>]*>We already have your application<\/h1>/)
    expect(words(html)).toBe(`${heading} ${body}`)
    expect(await draw('application', { ...runApplicationSurfaceExample, module: null, notice: { heading: '<b>x</b>', body: 'y' } })).toContain('&lt;b&gt;x&lt;/b&gt;')
  })

  it("places a policy in the site's prose with the one heading it holds", async () => {
    const html = await draw('policy', policySurfaceExample)
    expect(html).toMatch(/<div class="prose[^>]*><h1>Privacy Policy<\/h1>/)
    expect(html.match(/<h1/g)).toHaveLength(1)
  })
})
