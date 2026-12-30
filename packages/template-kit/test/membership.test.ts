// components/sections/Membership: what each offer includes, the offer that is
// highlighted, and that no layout prints a benefit beside an offer without it.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import { sections } from '../src/components/sections'
import { cheapestAt, comparedBenefits, featuredOf, includesBenefit, membershipOf } from '../src/components/sections/Membership/offers'

const row = (name: string, over: Record<string, unknown> = {}) => ({
  model: 'tiered',
  name,
  monthly_cents: null,
  annual_cents: 2500,
  lifetime_cents: null,
  onetime_cents: null,
  symbolic: false,
  featured: false,
  featured_label: null,
  benefits: ['A vote', 'The letter'],
  ...over,
})

const section = (items: unknown[]): Section => ({
  id: 'Membership-1',
  type: 'Membership',
  band: 'plain',
  bleed: 'full',
  variant: null,
  copy: { heading: 'Become a member', benefitsHeading: 'What members get' },
  media: {},
  links: [{ label: 'Join', url: '/join' }],
  data: { source: 'membership', items },
})

const program = (...items: unknown[]) => membershipOf(section(items))!

const OWN_LISTS = [
  row('Friend', { benefits: ['The letter'] }),
  row('Member', { annual_cents: 6000, benefits: ['The letter', 'A vote'], featured: true, featured_label: 'Where most people start' }),
  row('Sustainer', { annual_cents: 12000, benefits: ['the letter ', 'A vote', 'Dinner with the board'] }),
]

describe('membershipOf', () => {
  it('has one shared list when every offer includes the same benefits, in any order, case or spacing', () => {
    const m = program(row('A'), row('B', { benefits: [' the letter', 'A VOTE'] }))
    expect(m.sharedBenefits).toEqual(['A vote', 'The letter'])
    expect(comparedBenefits(m)).toEqual(['A vote', 'The letter'])
  })

  it('shares an empty list when no offer has benefits', () => {
    expect(program(row('A', { benefits: [] }), row('B', { benefits: undefined })).sharedBenefits).toEqual([])
  })

  it('keeps each offer’s own list, trimmed and without blanks, when they differ', () => {
    const m = program(row('A', { benefits: [' A vote ', '', '  ', 7] }), row('B'))
    expect(m.sharedBenefits).toBeNull()
    expect(m.offers.map((o) => o.benefits)).toEqual([['A vote'], ['A vote', 'The letter']])
  })

  it('differs when one offer includes more than the others, wherever it is', () => {
    expect(program(row('A'), row('B', { benefits: ['A vote'] })).sharedBenefits).toBeNull()
    expect(program(row('A', { benefits: [] }), row('B')).sharedBenefits).toBeNull()
  })

  it('labels only the offer that is marked', () => {
    const m = program(row('A', { featured_label: 'Not marked' }), row('B', { featured: true, featured_label: ' Start here ' }), row('C', { featured: true, featured_label: ' ' }))
    expect(m.offers.map((o) => [o.featured, o.featuredLabel])).toEqual([
      [false, null],
      [true, 'Start here'],
      [true, null],
    ])
  })
})

describe('comparedBenefits', () => {
  it('is every benefit once, in the order first named, and each offer says which it includes', () => {
    const m = program(...OWN_LISTS)
    const benefits = comparedBenefits(m)
    expect(benefits).toEqual(['The letter', 'A vote', 'Dinner with the board'])
    expect(m.offers.map((o) => benefits.map((b) => includesBenefit(o, b)))).toEqual([
      [true, false, false],
      [true, true, false],
      [true, true, true],
    ])
  })
})

describe('featuredOf', () => {
  it('is the offer the organization marked, over the one the layout would pick', () => {
    const m = program(row('A'), row('B'), row('C', { featured: true }))
    expect(featuredOf(m)?.name).toBe('C')
    expect(featuredOf(m)?.featuredLabel).toBeNull()
  })

  it('carries the marked offer’s label', () => {
    expect(featuredOf(program(...OWN_LISTS))?.featuredLabel).toBe('Where most people start')
  })

  it('is a marked offer that stands alone', () => {
    expect(featuredOf(program(row('A', { featured: true })))?.name).toBe('A')
  })

  it('with none marked, is the one standing offer, else the middle of three, else none', () => {
    const lifetime = { annual_cents: null, lifetime_cents: 50000 }
    expect(featuredOf(program(row('A'), row('B', { symbolic: true }), row('C', lifetime)))?.name).toBe('A')
    expect(featuredOf(program(row('A'), row('B'), row('C')))?.name).toBe('B')
    expect(featuredOf(program(row('A'), row('B'), row('C'), row('D')))).toBeNull()
    expect(featuredOf(program(row('A')))).toBeNull()
  })
})

/** A free tier as BackGold bakes it: 0 cents at each cadence the program offers, or once when it offers none. */
const FREE_WITH_CADENCES = row('Friend', { monthly_cents: 0, annual_cents: 0 })
const FREE_WITHOUT_CADENCES = row('Friend', { annual_cents: null, onetime_cents: 0 })
const PAID = [row('Member', { monthly_cents: 1000, annual_cents: null }), row('Sustainer', { annual_cents: 12000 })]

describe('a free tier beside paid ones', () => {
  it.each([
    ['with', FREE_WITH_CADENCES],
    ['without', FREE_WITHOUT_CADENCES],
  ])('has no price and no cadence in a program %s cadences', (_, free) => {
    const m = program(free, ...PAID)
    expect(m.offers.map((o) => [o.name, o.cents, o.cadences])).toEqual([
      ['Friend', {}, []],
      ['Member', { monthly: 1000 }, ['monthly']],
      ['Sustainer', { annual: 12000 }, ['annual']],
    ])
    expect(m.cadences).toEqual(['monthly', 'annual'])
    expect(cheapestAt(m, 'monthly')).toEqual({ amount: 1000, from: false })
    expect(cheapestAt(m, 'annual')).toEqual({ amount: 12000, from: false })
    expect(cheapestAt(m, 'onetime')).toBeNull()
  })

  it.each([
    ['with', FREE_WITH_CADENCES],
    ['without', FREE_WITHOUT_CADENCES],
  ])('is not a recurring offer in a program %s cadences, so with none marked the one paid membership is featured', (_, free) => {
    expect(featuredOf(program(free, row('Member')))?.name).toBe('Member')
  })

  it('can be the offer the organization marked', () => {
    expect(featuredOf(program({ ...FREE_WITH_CADENCES, featured: true }, ...PAID))?.name).toBe('Friend')
  })

  it('leaves no cadence when every tier is free', () => {
    expect(program(FREE_WITH_CADENCES, FREE_WITHOUT_CADENCES).cadences).toEqual([])
  })
})

describe('the layouts', () => {
  let container: AstroContainer
  beforeAll(async () => {
    container = await AstroContainer.create()
  })
  const draw = async (key: string, items: unknown[]) =>
    (await container.renderToString(sections[key as keyof typeof sections], { props: { section: section(items) } })).replace(/\s+/g, ' ')
  const words = (html: string) => html.replace(/<(script|style)\b.*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

  it('card lists each offer’s benefits under its name when they differ, and one list when they do not', async () => {
    const html = await draw('Membership', OWN_LISTS)
    const own = html.split('<h4').slice(1).map((part) => words(`<h4${part.split('</ul>')[0]}`))
    expect(own).toEqual(['Friend The letter', 'Member The letter A vote', 'Sustainer the letter A vote Dinner with the board'])
    const shared = await draw('Membership', [row('A'), row('B')])
    expect(shared).not.toContain('<h4')
    expect(shared.match(/The letter/g)).toHaveLength(1)
  })

  it('tiers prints each card’s own benefits, and the label on the marked card', async () => {
    const cards = (await draw('Membership:tiers', OWN_LISTS)).split('<li class="ms-tier').slice(1)
    expect(cards.map((card) => card.includes('A vote'))).toEqual([false, true, true])
    expect(cards.map((card) => card.includes('Dinner with the board'))).toEqual([false, false, true])
    expect(cards.map((card) => card.startsWith(' ms-tier-featured'))).toEqual([false, true, false])
    expect(cards.map((card) => card.includes('Where most people start'))).toEqual([false, true, false])
  })

  it.each([
    ['with', FREE_WITH_CADENCES],
    ['without', FREE_WITHOUT_CADENCES],
  ])('a free tier reads "Free" in a program %s cadences, and is no part of the card’s least price', async (_, free) => {
    const items = [free, ...PAID]
    const card = await draw('Membership', items)
    expect([...card.matchAll(/<p class="ms-line"[^>]*>(.*?)<\/p>/g)].map((m) => words(m[1]!))).toEqual(['$10 /mo a month', '$120 /yr a year'])
    expect(card).toContain('3 ways to join: Friend, Member and Sustainer')
    const tiers = (await draw('Membership:tiers', items)).split('<li class="ms-tier').slice(1)
    expect(words(/<p class="ms-tier-price"[^>]*>(.*?)<\/p>/.exec(tiers[0]!)![1]!)).toBe('Free')
    expect(tiers[0]).not.toContain('ms-tier-or')
    const heads = (await draw('Membership:compare', items)).split('<th scope="col"').slice(2).map((th) => words(`<th${th.split('</th>')[0]}`))
    expect(heads).toEqual(['Friend Free', 'Member $10 /mo a month', 'Sustainer $120 /yr a year'])
    for (const html of [card, ...tiers]) expect(words(html)).not.toMatch(/\$0/)
  })

  it('card says "Free" once, with no switch, when every tier is free', async () => {
    const html = await draw('Membership', [FREE_WITH_CADENCES, { ...FREE_WITH_CADENCES, name: 'Volunteer' }])
    expect([...html.matchAll(/<p class="ms-line"[^>]*>(.*?)<\/p>/g)].map((m) => words(m[1]!))).toEqual(['Free'])
    expect(html).not.toContain('data-ms-switch')
  })

  it('compare checks a cell only where the offer includes the benefit, and says so in words', async () => {
    const body = (await draw('Membership:compare', OWN_LISTS)).split('<tbody')[1]!.split('</tbody>')[0]!
    const table = body.split('<tr').slice(1).map((tr) => tr.split(/<t[hd]\b/).slice(1).map((cell) => words(`<td${cell}`)))
    expect(table).toEqual([
      ['The letter', 'Included', 'Included', 'Included'],
      ['A vote', '– Not included', 'Included', 'Included'],
      ['Dinner with the board', '– Not included', '– Not included', 'Included'],
    ])
  })
})
