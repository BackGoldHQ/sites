// components/sections/Membership: what each offer includes, the offer that is
// highlighted, and that no layout prints a benefit beside an offer without it.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import { sections } from '../src/components/sections'
import { comparedBenefits, featuredOf, includesBenefit, membershipOf } from '../src/components/sections/Membership/offers'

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
