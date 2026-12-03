// lib/convention.ts includedWords: which packages hold an add-on, in words.
import { describe, expect, it } from 'vitest'
import { includedWords } from '../src/lib/convention'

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
