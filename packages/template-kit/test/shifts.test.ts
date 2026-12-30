// A shift's own page: lib/shifts.ts openShift, which asks for a shift's
// sign-up card only once the feed has listed it, and the page's card, in the
// page when the shift carries it and in its frame when it does not.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { BackgoldContent, ShiftsOptions, ShiftsResponse } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import { CONTENT_API_EXAMPLES, siteModuleExample } from '#contract/content-api-examples'
import VolunteerDetail from '../src/components/volunteer/detail.astro'
import { openShift, type ShiftRow } from '../src/lib/shifts'

const example = (CONTENT_API_EXAMPLES.ShiftsResponse as ShiftsResponse).shifts[0]!
const row = (slug: string): ShiftRow => ({ ...example, slug, title: slug })

/** A feed of two pages, and what was asked of it. */
function feed(answer: (opts: ShiftsOptions) => ShiftRow['signup_module'] = () => siteModuleExample) {
  const asked: ShiftsOptions[] = []
  const client = {
    shifts: async (opts: ShiftsOptions = {}) => {
      asked.push(opts)
      const rows = opts.cursor === 'later' ? [row('canvass')] : [row('phone-bank'), row('greeters')]
      const shifts = rows.map((shift) => (shift.slug === opts.signupModule ? { ...shift, signup_module: answer(opts) } : shift))
      return { shifts, next_cursor: opts.cursor === 'later' ? null : 'later' }
    },
  } as unknown as BackgoldContent
  return { asked, client }
}

describe('openShift', () => {
  it("asks for a listed shift's card, on the page of the feed that holds it", async () => {
    const { asked, client } = feed()
    const open = await openShift(client, 'canvass', true)
    expect(open?.shift.signup_module).toEqual(siteModuleExample)
    expect(open?.keep).toBe(true)
    expect(asked).toEqual([{ limit: 50 }, { limit: 50, cursor: 'later' }, { limit: 50, cursor: 'later', signupModule: 'canvass', onNoStore: expect.any(Function) }])
  })

  it('never asks by a slug the feed does not list', async () => {
    const { asked, client } = feed()
    expect(await openShift(client, 'made-up', true)).toBeNull()
    expect(asked.some((opts) => opts.signupModule !== undefined)).toBe(false)
  })

  it('asks for no card on a site the api sends none to', async () => {
    const { asked, client } = feed()
    expect(await openShift(client, 'greeters', false)).toEqual({ shift: row('greeters'), keep: true })
    expect(asked).toEqual([{ limit: 50 }])
  })

  it('is a page to store when the shift is for some people only, and not when its card did not render', async () => {
    const gated = feed(() => null)
    expect(await openShift(gated.client, 'greeters', true)).toEqual({ shift: { ...row('greeters'), signup_module: null }, keep: true })
    const unrendered = feed((opts) => (opts.onNoStore?.(), null))
    expect(await openShift(unrendered.client, 'greeters', true)).toEqual({ shift: { ...row('greeters'), signup_module: null }, keep: false })
  })

  it('is the shift as listed, on a page not to store, when its card cannot be read; null when the feed cannot', async () => {
    const failing = feed(() => {
      throw new Error('api down')
    })
    expect(await openShift(failing.client, 'greeters', true)).toEqual({ shift: row('greeters'), keep: false })
    expect(await openShift({ shifts: async () => Promise.reject(new Error('api down')) } as unknown as BackgoldContent, 'greeters', true)).toBeNull()
  })
})

describe("a shift's sign-up card", () => {
  let container: AstroContainer
  beforeAll(async () => {
    container = await AstroContainer.create()
  })
  const site = { brand: null, theme: null, style: null }
  const locals = { backgold: { setup: null, preview: null, siteUrl: null, site }, template: {} } as unknown as App.Locals
  const draw = (over: Partial<ShiftRow>) =>
    container.renderToString(VolunteerDetail, { props: { shift: { ...row('greeters'), ...over }, partOf: null, siteName: 'Pine Valley' }, locals, request: new Request('https://pinevalleyliberty.org/volunteer/greeters') })

  it('is placed in the page when the shift carries it', async () => {
    const html = await draw({ signup_module: siteModuleExample })
    expect(html).toContain(siteModuleExample.html)
    expect(html).not.toContain('<iframe')
  })

  it.each([null, undefined])('is its frame when signup_module is %s', async (signup_module) => {
    const html = await draw({ signup_module })
    expect(html).toContain('<iframe')
    expect(html).not.toContain('class="bg-module"')
  })
})
