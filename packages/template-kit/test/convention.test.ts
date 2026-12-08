// lib/convention.ts: which packages hold an add-on, in words; how far off a
// convention is; which package a `?package=` value chooses; a speaker's bio
// as paragraphs; where "Become a sponsor" leads; what is said before sales;
// the organization's sign-up among a site's areas; what a page made of
// convention sections asks of the route, which of them leads it, their
// words, and the links a section leaves out on its own page; where the
// hero's "See the packages" leads; when such a page falls back to what its
// address draws without it.
import { describe, expect, it } from 'vitest'
import {
  BEFORE_SALES,
  bioParagraphs,
  chosenPackage,
  claimSignup,
  conventionSectionsOf,
  daysAway,
  includedWords,
  isConventionSection,
  isLead,
  leadsWithConvention,
  markLead,
  pageFallsBack,
  packagesLine,
  priceLine,
  seePackagesHref,
  signupOf,
  sponsorPurchaseHref,
  stateWords,
  unlessHere,
  wordsOf,
} from '../src/lib/convention'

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

describe('before sales', () => {
  const now = new Date('2026-12-04T12:00:00.000Z')
  const pkg = (state: string, extra: Record<string, unknown> = {}) =>
    ({ id: 'p', name: 'Base', state, price_cents: 10000, opens_at: null, windows: [], entitlements: [], ...extra }) as never
  it('never says a package is closed while the convention is announced', () => {
    expect(stateWords(pkg('closed'), 'America/Denver')).toBe('Registration closed')
    expect(stateWords(pkg('closed'), 'America/Denver', { salesOpenAt: null, now })).toBeNull()
    expect(stateWords(pkg('not_open'), 'America/Denver', { salesOpenAt: null, now })).toBeNull()
  })
  it('says the day a package opens: its own, else its first window ahead, else the convention\'s', () => {
    expect(stateWords(pkg('not_open', { opens_at: '2027-03-01T15:00:00.000Z' }), 'America/Denver', { salesOpenAt: null, now })).toBe('Opens Mar 1')
    expect(stateWords(pkg('closed', { windows: [{ starts_at: '2027-04-10T15:00:00.000Z' }] }), 'America/Denver', { salesOpenAt: null, now })).toBe('Opens Apr 10')
    expect(stateWords(pkg('closed'), 'America/Denver', { salesOpenAt: '2027-05-02T15:00:00.000Z', now })).toBe('Opens May 2')
  })
  it('says once for the block that registration is not open yet, only while some package has no day', () => {
    expect(packagesLine('announced', null, [pkg('closed'), pkg('closed')], now)).toBe(BEFORE_SALES)
    expect(packagesLine('announced', '2027-05-02T15:00:00.000Z', [pkg('closed')], now)).toBeNull()
    expect(packagesLine('on_sale', null, [pkg('closed')], now)).toBeNull()
  })
  it('the one line: the day registration opens, else that it is not open yet', () => {
    const c = (sales_open_at: string | null) => ({ phase: 'announced', sales_open_at, offer: { packages: [], addons: [], windows: [] } }) as never
    expect(priceLine(c(null), 'America/Denver')).toBe(BEFORE_SALES)
    expect(priceLine(c('2027-03-01T15:00:00.000Z'), 'America/Denver')).toBe('Registration opens March 1, 2027')
  })
})

describe('signupOf', () => {
  const section = (type: string, iframe: string | null) => ({ id: type, type, embed: iframe === null ? null : { iframe, script: '' } })
  const areas = (sections: unknown[]) => ({ above_footer: [{ key: 'k', label: 'k', from: null, until: null, sections }] }) as never
  it('is the first email sign-up an area carries with a frame to post to', () => {
    expect(signupOf(areas([section('Cta', 'https://x'), section('SignupCapture', 'https://api.backgold.com/embed/s')]))?.type).toBe('SignupCapture')
  })
  it('is null with none, or one with no frame', () => {
    expect(signupOf(areas([section('SignupCapture', null)]))).toBeNull()
    expect(signupOf(null)).toBeNull()
  })
})

describe('convention sections', () => {
  const s = (type: string, variant: string | null = null) => ({ id: `${type}-${variant ?? 'default'}`, type, variant })
  it('knows the eight types and nothing else', () => {
    expect(isConventionSection(s('ConventionHero'))).toBe(true)
    expect(isConventionSection(s('ConventionPages'))).toBe(true)
    expect(isConventionSection(s('Hero'))).toBe(false)
    expect(isConventionSection(s('Convention'))).toBe(false)
  })
  it('reads what a page holds: any, nothing else, the registration frame', () => {
    expect(conventionSectionsOf([s('Faq'), s('Cta')])).toEqual({ holds: false, only: false, frame: false })
    expect(conventionSectionsOf([])).toEqual({ holds: false, only: false, frame: false })
    expect(conventionSectionsOf([s('ConventionHero'), s('Faq')])).toEqual({ holds: true, only: false, frame: false })
    expect(conventionSectionsOf([s('ConventionHero'), s('ConventionRegister')])).toEqual({ holds: true, only: true, frame: false })
    expect(conventionSectionsOf([s('ConventionRegister', 'frame')])).toEqual({ holds: true, only: true, frame: true })
  })
  it('leads a page with the hero, the sponsors, or a layout drawn in full', () => {
    expect(leadsWithConvention([s('ConventionHero'), s('Faq')])).toBe(true)
    expect(leadsWithConvention([s('ConventionSponsors')])).toBe(true)
    expect(leadsWithConvention([s('ConventionProgram', 'full')])).toBe(true)
    expect(leadsWithConvention([s('ConventionPackages', 'full')])).toBe(true)
    expect(leadsWithConvention([s('ConventionSpeakers', 'grid')])).toBe(true)
    expect(leadsWithConvention([s('ConventionRegister', 'frame')])).toBe(true)
  })
  it('never leads with a teaser, a strip, the cards, the band, the facts or the pages, nor from below the first section', () => {
    expect(leadsWithConvention([s('ConventionProgram')])).toBe(false)
    expect(leadsWithConvention([s('ConventionProgram', 'teaser')])).toBe(false)
    expect(leadsWithConvention([s('ConventionSpeakers', 'strip')])).toBe(false)
    expect(leadsWithConvention([s('ConventionPackages', 'cards')])).toBe(false)
    expect(leadsWithConvention([s('ConventionRegister')])).toBe(false)
    expect(leadsWithConvention([s('ConventionFacts')])).toBe(false)
    expect(leadsWithConvention([s('ConventionPages')])).toBe(false)
    expect(leadsWithConvention([s('Faq'), s('ConventionHero')])).toBe(false)
    expect(leadsWithConvention([])).toBe(false)
  })
  it('marks one lead a request, by section id', () => {
    const locals = {}
    expect(isLead(locals, { id: 'a' })).toBe(false)
    markLead(locals, 'a')
    expect(isLead(locals, { id: 'a' })).toBe(true)
    expect(isLead(locals, { id: 'b' })).toBe(false)
    expect(isLead({}, { id: 'a' })).toBe(false)
  })
  it('gives the sign-up to the first section of a request that asks', () => {
    const locals = {}
    expect(claimSignup(locals)).toBe(true)
    expect(claimSignup(locals)).toBe(false)
    expect(claimSignup({})).toBe(true)
  })
  it('reads the words a section sets, null for an empty or missing one', () => {
    expect(wordsOf({ copy: { kicker: 'Saturday', heading: '  ', body: 'Bring a friend.' } })).toEqual({ kicker: 'Saturday', heading: null, body: 'Bring a friend.' })
    expect(wordsOf({ copy: {} })).toEqual({ kicker: null, heading: null, body: null })
    expect(wordsOf({ copy: { heading: 3 } } as never)).toEqual({ kicker: null, heading: null, body: null })
  })
  it('never links a section to the page it is on', () => {
    expect(unlessHere('/program', '/')).toBe('/program')
    expect(unlessHere('/program', '/program')).toBeNull()
    expect(unlessHere('/program', '/program/')).toBeNull()
    expect(unlessHere('/packages', '/program')).toBe('/packages')
  })
})

describe('a convention section page', () => {
  /** A convention read holding what a page needs: `packages` packages (with an add-on), sessions, speakers, sponsors. */
  const conv = (holds: { packages?: number; sessions?: boolean; speakers?: boolean; sponsors?: boolean } = {}) =>
    ({
      phase: 'on_sale',
      offer: { packages: Array.from({ length: holds.packages ?? 0 }, (_, i) => ({ id: `p${i}` })), addons: [{ id: 'a' }], windows: [] },
      program: { days: [{ sessions: holds.sessions ? [{ id: 's' }] : [] }], speakers: holds.speakers ? [{ id: 'sp' }] : [] },
      sponsors: { tiers: holds.sponsors ? [{ sponsors: [{}] }] : [], sponsorships: [] },
    }) as never
  const page = (...types: string[]) => ({ holds: true, only: types.every((t) => t.startsWith('Convention')), frame: false })

  it('leads "See the packages" to the packages section on the page, at its own anchor', () => {
    expect(seePackagesHref([{ type: 'ConventionHero', options: {} }, { type: 'ConventionPackages', options: {} }], conv({ packages: 2 }))).toBe('#packages')
    expect(seePackagesHref([{ type: 'ConventionPackages', options: { anchorId: 'seats' } }], conv({ packages: 2 }))).toBe('#seats')
  })
  it('else to /packages when that page exists, else nowhere', () => {
    expect(seePackagesHref([{ type: 'ConventionHero', options: {} }], conv({ packages: 2 }))).toBe('/packages')
    expect(seePackagesHref([], conv({ packages: 1 }))).toBe('/packages')
    expect(seePackagesHref([{ type: 'ConventionHero', options: {} }], { ...conv({ packages: 1 }), offer: { packages: [{ id: 'p' }], addons: [], windows: [] } } as never)).toBeNull()
  })

  it('falls back while the convention does not read, only when the page is all convention sections', () => {
    expect(pageFallsBack(page('ConventionHero'), null, '/')).toBe(true)
    expect(pageFallsBack(page('ConventionHero', 'Faq'), null, '/')).toBe(false)
  })
  it('falls back at a convention address whose page the event does not hold', () => {
    expect(pageFallsBack(page('ConventionSpeakers'), conv({ sessions: true }), '/speakers')).toBe(true)
    expect(pageFallsBack(page('ConventionProgram'), conv({ packages: 1 }), '/program/')).toBe(true)
    expect(pageFallsBack(page('ConventionSpeakers'), conv({ speakers: true }), '/speakers')).toBe(false)
    expect(pageFallsBack(page('ConventionRegister'), conv(), '/register')).toBe(false)
    expect(pageFallsBack(page('ConventionHero'), conv(), '/')).toBe(false)
  })
  it('never falls back at an address of its own, nor with an ordinary section on the page', () => {
    expect(pageFallsBack(page('ConventionSpeakers'), conv(), '/our-speakers')).toBe(false)
    expect(pageFallsBack(page('ConventionSpeakers', 'Faq'), conv(), '/speakers')).toBe(false)
  })
})
