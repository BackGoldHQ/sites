// lib/convention.ts: which packages hold an add-on, in words; how far off a
// convention is; which package a `?package=` value chooses; a speaker's bio
// as paragraphs; where "Become a sponsor" leads.
import { describe, expect, it } from 'vitest'
import { bioParagraphs, chosenPackage, daysAway, includedWords, sponsorPurchaseHref } from '../src/lib/convention'

type Kind = 'meal_breakout' | 'gala_seat' | 'reception'
const pkg = (id: string, name: string, holds: Partial<Record<Kind, number>>) => ({
  id,
  name,
  entitlements: Object.entries(holds).map(([kind, count]) => ({ kind, label: kind, count })),
})
const addon = (kind: Kind | null, includedIn: string[]) => ({
  group: kind ? { kind, label: kind } : null,
  included_in: includedIn,
  entitlements: kind ? [{ kind, label: kind, count: 1 }] : [],
})

describe('includedWords', () => {
  const packages = [
    pkg('a', 'Essentials', { reception: 2 }),
    pkg('b', 'Market', { meal_breakout: 2 }),
    pkg('c', 'Weekend', { meal_breakout: 1 }),
    pkg('d', 'Entertainment', { meal_breakout: 5, gala_seat: 1 }),
    pkg('e', 'Premiere', { meal_breakout: 5, gala_seat: 1 }),
    pkg('f', 'Gold', { meal_breakout: 2 }),
  ]
  const meal = (ids: string[]) => addon('meal_breakout', ids)
  // Five add-ons grant a speaker meal; a package holding five has them all.
  const meals = [meal(['b', 'c', 'd', 'e', 'f']), meal(['b', 'c', 'd', 'e', 'f']), meal(['b', 'c', 'd', 'e', 'f']), meal(['b', 'c', 'd', 'e', 'f']), meal(['b', 'c', 'd', 'e', 'f'])]
  const gala = addon('gala_seat', ['d', 'e'])
  const merch = addon(null, ['a'])
  const offer = { packages, addons: [...meals, gala, merch] } as never

  it('says which packages hold every add-on of the kind, then which choose, one sentence a count in listing order', () => {
    expect(includedWords(meals[0]!, offer)).toEqual([
      'Included in Entertainment and Premiere',
      'Market and Gold include 2 of your choice',
      'Weekend includes one of your choice',
    ])
  })

  it('is "Included in" alone when the packages hold as many as the add-ons that grant the kind', () => {
    expect(includedWords(gala, offer)).toEqual(['Included in Entertainment and Premiere'])
  })

  it('names the packages the read names for an add-on with no group', () => {
    expect(includedWords(merch, offer)).toEqual(['Included in Essentials'])
  })

  it('says nothing when no listed package holds it', () => {
    expect(includedWords(addon('reception', ['zz']), offer)).toEqual([])
  })

  it('only choosing packages, a single one', () => {
    const one = { packages: [pkg('c', 'Weekend', { meal_breakout: 1 })], addons: [meal(['c']), meal(['c'])] } as never
    expect(includedWords(meal(['c']), one)).toEqual(['Weekend includes one of your choice'])
  })
})

describe('daysAway', () => {
  const start = '2028-02-17T15:00:00.000Z'
  const zone = 'America/Denver'
  it('counts calendar days in the event zone until it starts', () => {
    expect(daysAway({ phase: 'on_sale' }, start, zone, new Date('2026-12-03T20:00:00.000Z'))).toBe('441 days away')
    expect(daysAway({ phase: 'announced' }, start, zone, new Date('2028-02-16T08:00:00.000Z'))).toBe('Tomorrow')
    expect(daysAway({ phase: 'sold_out' }, start, zone, new Date('2028-02-17T08:00:00.000Z'))).toBe('Today')
  })
  it('says nothing once it has started, during or after, or for a start it cannot read', () => {
    expect(daysAway({ phase: 'on_sale' }, start, zone, new Date('2028-02-17T16:00:00.000Z'))).toBeNull()
    expect(daysAway({ phase: 'during' }, start, zone, new Date('2026-12-03T20:00:00.000Z'))).toBeNull()
    expect(daysAway({ phase: 'after' }, start, zone, new Date('2026-12-03T20:00:00.000Z'))).toBeNull()
    expect(daysAway({ phase: 'on_sale' }, 'not a date', zone, new Date())).toBeNull()
  })
})

describe('chosenPackage', () => {
  const offer = { packages: [{ id: 'ett_a', name: 'Delegate' }, { id: 'ett_b', name: 'Premiere' }] } as never
  it('is the package the read lists under that id', () => {
    expect(chosenPackage({ phase: 'on_sale', offer }, 'ett_b')).toMatchObject({ id: 'ett_b', name: 'Premiere' })
  })
  it('drops any value that is not one of the event’s packages, and every choice once it is over', () => {
    expect(chosenPackage({ phase: 'on_sale', offer }, 'ett_zz')).toBeNull()
    expect(chosenPackage({ phase: 'on_sale', offer }, '<script>')).toBeNull()
    expect(chosenPackage({ phase: 'on_sale', offer }, null)).toBeNull()
    expect(chosenPackage({ phase: 'after', offer }, 'ett_a')).toBeNull()
  })
})

describe('bioParagraphs', () => {
  it('splits a bio on its blank lines', () => {
    expect(bioParagraphs('Chairs the county party.\n\n  Ran for the state senate twice.  \n')).toEqual(['Chairs the county party.', 'Ran for the state senate twice.'])
  })
  it('is empty for no bio', () => {
    expect(bioParagraphs(null)).toEqual([])
    expect(bioParagraphs('  \n\n ')).toEqual([])
  })
})

describe('sponsorPurchaseHref', () => {
  const sponsorships = [{ id: 'est_1' }] as never
  const url = 'https://app.backgold.com/e/pine-valley/liberty-dinner/sponsor'
  it('is the purchase page while sponsorships are open and one is listed', () => {
    expect(sponsorPurchaseHref({ sponsorships_open: true, sponsorships, purchase_url: url })).toBe(url)
  })
  it('is null with no page, once closed, with nothing listed, or for an address that is not safe', () => {
    expect(sponsorPurchaseHref({ sponsorships_open: true, sponsorships, purchase_url: null })).toBeNull()
    expect(sponsorPurchaseHref({ sponsorships_open: false, sponsorships, purchase_url: url })).toBeNull()
    expect(sponsorPurchaseHref({ sponsorships_open: true, sponsorships: [], purchase_url: url })).toBeNull()
    expect(sponsorPurchaseHref({ sponsorships_open: true, sponsorships, purchase_url: 'javascript:alert(1)' })).toBeNull()
  })
})
