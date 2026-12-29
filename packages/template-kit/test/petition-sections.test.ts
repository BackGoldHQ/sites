// The sections around a petition, from the contract's own rows: signers by
// council district, top recruiters, who decides, the live list, the share
// pictures, and two sections of a pair in one band.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { PageResponse, Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import PageSections from '../src/components/PageSections.astro'
import { sections } from '../src/components/sections'
import { countdown } from '../src/lib/countdown'
import { signCardInView, signCardOf } from '../src/lib/sign-card'
import { officialsView, pagePetition, recruiterRows, sharePictures } from '../src/lib/petition'
import type { TemplateConfig } from '../src/template'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const locals = () => ({ backgold: { setup: null, preview: null, siteUrl: null, site: { brand: null, theme: null, style: null } } }) as unknown as App.Locals

const section = (type: string, over: Partial<Record<keyof Section, unknown>> = {}) =>
  ({ id: `${type}-1`, type, band: 'panel', bleed: 'full', variant: null, copy: {}, media: {}, links: [], options: {}, ...over }) as unknown as Section

/** A section's markup without its styles and scripts, and that markup's words. */
async function draw(key: string, over: Partial<Record<keyof Section, unknown>>) {
  const html = (await container.renderToString(sections[key as keyof typeof sections], { props: { section: section(key.split(':')[0]!, over) }, locals: locals() })).replace(/<(style|script)[\s\S]*?<\/\1>/g, '')
  return { html, words: html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() }
}

const items = (source: string, ...rows: unknown[]) => ({ data: { source, items: rows } })

describe('PetitionDistricts', () => {
  const counts = {
    place: { geoid: '4800001', name: 'Pine Valley' },
    label_kind: 'ward',
    districts: [
      { key: 'a', label: '1', count: 520, few: false },
      { key: 'b', label: '2', count: null, few: true },
      { key: 'c', label: '3', count: 130, few: false },
    ],
    elsewhere: 634,
    total: 1284,
  }

  it('scales each bar to the largest count, and never hints at a count under ten', async () => {
    const { html, words } = await draw('PetitionDistricts', { copy: { heading: 'Who has signed' }, ...items('petition_districts', counts) })
    expect([...html.matchAll(/<i(?: style="([^"]*)")?/g)].map((m) => m[1])).toEqual(['width:100.0%', undefined, 'width:25.0%'])
    expect(words).toContain('650 of 1,284 live in Pine Valley. Elsewhere 634')
    expect(words).toContain('Ward 2 , Fewer than 10')
    expect(words).toContain('We show a district’s number once it has ten signers.')
  })

  it('explains the ten only beside a district under it, and has no Elsewhere row for nobody', async () => {
    const { words } = await draw('PetitionDistricts', items('petition_districts', { ...counts, districts: [counts.districts[0]], elsewhere: 0, total: 520 }))
    expect(words).not.toMatch(/ten signers|Elsewhere/)
  })

  it('draws nothing with no row, or with no signer in a district', async () => {
    for (const rows of [[], [{ ...counts, elsewhere: counts.total }]]) expect((await draw('PetitionDistricts', { copy: { heading: 'Who has signed' }, ...items('petition_districts', ...rows) })).words).toBe('')
  })
})

describe('PetitionRecruiters', () => {
  it('names each with a place, initials and a count in words', async () => {
    const rows = items('petition_recruiters', { rank: 1, name: 'James T.', count: 1034 }, { rank: 2, name: 'A neighbor', count: 1 })
    expect(recruiterRows(section('PetitionRecruiters', rows)).map(({ rank, initials, count, noun }) => [rank, initials, count, noun])).toEqual([
      ['01', 'JT', '1,034', 'signers'],
      ['02', null, '1', 'signer'],
    ])
    expect((await draw('PetitionRecruiters', { copy: { heading: 'Top recruiters' }, ...rows })).words).toContain('A neighbor brought 1 signer')
  })

  it('draws nothing until somebody has brought a signer', async () => {
    expect((await draw('PetitionRecruiters', { copy: { heading: 'Top recruiters' }, ...items('petition_recruiters') })).words).toBe('')
  })
})

describe('PetitionOfficials', () => {
  const official = (id: string, stance: string | null, source_url: string | null = stance && 'https://example.org/minutes', source_label: string | null = null) => ({ id, name: `Name ${id}`, title: `District ${id}`, stance, source_url, source_label, noted_at: stance && '2026-10-15T15:00:00.000Z' })
  const event = { name: 'Public Safety Committee', label: 'The hearing', starts_at: '2027-01-21T19:00:00.000Z', timezone: 'America/Chicago', venue_name: 'City Hall', city: 'Pine Valley', state: 'TX', is_online: false, page_url: 'https://app.backgold.com/e/pine-valley/hearing' }
  const row = (officials: unknown[], over = {}) => items('petition_officials', { officials, positions: { org_name: 'Pine Valley Liberty' }, event, ...over })
  const copy = { kicker: 'Who decides', heading: 'Three council members', standHeading: 'Where they stand' }

  it('groups them by where they stand, each position with its source', async () => {
    const { html, words } = await draw('PetitionOfficials', { copy, ...row([official('1', 'supports', undefined, 'Oct 14 minutes'), official('2', null), official('3', 'supports')]) })
    expect([...html.matchAll(/class="officials-count" data-stance="(\w+)"/g)].map((m) => m[1])).toEqual(['supports', 'unsaid'])
    expect(html).toContain('data-columns="2"')
    expect(words).toContain('Oct 14 minutes for Name 1’s position')
    expect(words).toContain('Source for Name 3’s position')
    expect(words).toContain('1 has not said')
    expect(words).toContain('Updated Oct 15, 2026')
    expect(words).toContain('Positions are marked by Pine Valley Liberty.')
    expect(words).not.toMatch(/correction/i)
  })

  it('counts a position with no link it can rest on as not said', () => {
    const view = officialsView(section('PetitionOfficials', row([official('1', 'opposes', null), official('2', 'opposes', 'javascript:alert(1)')])))
    expect(view?.groups.map(({ key, count }) => [key, count])).toEqual([['unsaid', 2]])
    expect(view?.stacked).toBe(true)
  })

  it("draws the event in its own time zone, unless the section says not to", async () => {
    const { html, words } = await draw('PetitionOfficials', { copy, ...row([official('1', null)]) })
    expect(words).toContain('Thursday, January 21, 2027, 1:00 PM CST')
    expect(words).toContain('City Hall · Pine Valley, TX')
    expect(html).toContain('href="https://app.backgold.com/e/pine-valley/hearing"')
    expect(html).toContain('data-event="row"')
    for (const over of [{ options: { showHearing: false }, ...row([official('1', null)]) }, row([official('1', null)], { event: null })]) expect((await draw('PetitionOfficials', { copy, ...over })).html).not.toContain('officials-event')
  })

  it('sets the event beside a lede', async () => {
    const { html, words } = await draw('PetitionOfficials', { copy: { ...copy, lede: 'The council votes in January.' }, ...row([official('1', null)]) })
    expect(words).toContain('Three council members The council votes in January.')
    expect(html).toContain('data-event="beside"')
  })

  it('draws nothing with no officials', async () => {
    for (const rows of [items('petition_officials'), row([])]) expect((await draw('PetitionOfficials', { copy, ...rows })).words).toBe('')
  })

  it('says how far off the day is on its own calendar', () => {
    const at = (now: string) => countdown(event.starts_at, event.timezone, new Date(now))
    expect(at('2026-12-27T18:00:00Z')).toBe('in 25 days')
    // 11 PM on the 20th in Chicago, already the 21st in UTC.
    expect(at('2027-01-21T05:00:00Z')).toBe('tomorrow')
    expect(at('2027-01-22T03:00:00Z')).toBe('today')
    expect(at('2027-01-22T07:00:00Z')).toBeNull()
    expect(countdown('soon', 'UTC', new Date())).toBeNull()
  })
})

const ticker = { variant: 'list', copy: { heading: 'Live activity' }, embed: { iframe: 'https://api.backgold.com/embed/movement-ticker/lp_home/MovementTicker-1', script: 'https://secure.backgold.com/embed.js' } }

describe("MovementTicker's list", () => {
  it('frames the list with its heading inside, and draws nothing without a frame', async () => {
    const { html, words } = await draw('MovementTicker:list', ticker)
    expect(html).toMatch(/src="[^"]+\/MovementTicker-1\?layout=list&/)
    expect(html).toContain('--bg-embed-height:var(--ticker-list-height)')
    expect(words).toBe('')
    expect((await draw('MovementTicker:list', { ...ticker, embed: null })).html.trim()).toBe('')
  })
})

describe('a petition’s share pictures', () => {
  const petition = { slug: 'levy', title: 'Freeze the levy', share_pictures: { square: 'https://api.backgold.com/p/square.png?count=12', story: 'https://api.backgold.com/p/story.png?count=12' } }

  it("are read from the page's Petition section, each with an address to keep it", () => {
    const found = pagePetition([section('Cta'), section('Petition', { data: { source: 'petition', items: [], petition } })])
    expect(sharePictures(found).map(({ format, size, download }) => [format, size, download])).toEqual([
      ['square', '1080 × 1080', 'https://api.backgold.com/p/square.png?count=12&download=1'],
      ['story', '1080 × 1920', 'https://api.backgold.com/p/story.png?count=12&download=1'],
    ])
  })

  it('are none without a petition, or with an address that is not one', () => {
    expect(sharePictures(pagePetition([section('Petition')]))).toEqual([])
    expect(sharePictures({ ...petition, share_pictures: { square: 'javascript:alert(1)' } } as never)).toEqual([])
  })
})

describe("a petition frame's sign card", () => {
  const card = { top: 1100, height: 700 }

  it('is placed by its message, and by no other', () => {
    expect(signCardOf({ type: 'givegold:sign-card', ...card })).toEqual(card)
    for (const data of [null, 'card', { type: 'givegold:resize', height: 700 }, { type: 'givegold:sign-card', top: 1100 }, { type: 'givegold:sign-card', top: -1, height: 700 }, { type: 'givegold:sign-card', top: '1100', height: 700 }]) expect(signCardOf(data)).toBeNull()
  })

  it('is on screen once enough of it shows to read its heading, until as little is left', () => {
    const seen = (frameTop: number) => signCardInView(card, frameTop, 768)
    expect([65, -400, -452, -453, -1100, -1680, -1681].map(seen)).toEqual([false, false, true, true, true, true, false])
    expect(signCardInView({ top: 0, height: 60 }, 700, 768)).toBe(true)
  })
})

describe("a template's section pairs", () => {
  const page = async (list: Section[], sectionPairs?: TemplateConfig['sectionPairs']) =>
    (await container.renderToString(PageSections, { props: { template: { sections, sectionPairs } as unknown as TemplateConfig, page: { page: { is_home: true, title: 'Home' }, sections: list } as unknown as PageResponse, siteName: 'Pine Valley' }, locals: locals(), request: new Request('https://pinevalley.org/') })).replace(/<(style|script)[\s\S]*?<\/\1>/g, '')
  const list = section('MovementTicker', ticker)
  const recruiters = section('PetitionRecruiters', items('petition_recruiters', { rank: 1, name: 'James T.', count: 3 }))
  const PAIRS = [['MovementTicker:list', 'PetitionRecruiters']] as const

  it('share one band when they follow one another on it', async () => {
    const html = await page([list, recruiters], PAIRS)
    expect(html.match(/section-pair/g)).toHaveLength(1)
    expect(html.indexOf('section-pair')).toBeLessThan(html.indexOf('data-type="MovementTicker"'))
    expect(html).toContain('data-type="PetitionRecruiters"')
  })

  it('share it when one is a contained card on its own', async () => {
    expect(await page([{ ...list, bleed: 'contained' }, recruiters], PAIRS)).toContain('section-pair')
  })

  it('stay apart in another order, on two bands, or on a template that names none', async () => {
    for (const html of [await page([recruiters, list], PAIRS), await page([list, { ...recruiters, band: 'plain' }], PAIRS), await page([list, recruiters])]) expect(html).not.toContain('section-pair')
  })
})
