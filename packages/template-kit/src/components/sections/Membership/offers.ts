// A Membership's rows as its layouts draw them. BackGold bakes the rows from
// the organization's membership program, one per offer its join page sells,
// in the join page's order: each tier of a tiered program, else the program's
// one plan. A row's `<cadence>_cents` is what the join page charges for it at
// that cadence (a donation program's minimum), null where it is not sold so;
// a free program's one row has no amount at all. A free tier beside paid ones
// is a row at 0 cents, at each cadence the program offers or at one time when
// it offers none; it has no dues, so here it has no price and no cadence, as a
// free program's offer has none, and reads "Free". `symbolic` marks a tier
// whose price carries a meaning in its digits ("Spirit of ’71" at $19.71).
// `benefits` is what that offer includes: a tier's own list when it has one,
// else the program's, so rows can differ. `featured` marks the tier the
// organization leads with, and `featured_label` is its words for it, if any.
//
// No layout prints a benefit beside an offer that does not include it: they
// draw one list for the program only when every offer has the same one
// (`sharedBenefits`), and each offer's own otherwise.
//
// Every figure shown is a row's cents, to the cent: a symbolic $19.71 is
// never rounded to a price the join page does not charge. The cadences are
// worded and ordered here (monthly, annual, lifetime, one time), so the three
// layouts say a price the same way. A row of a model this does not know, or a
// priced model's row with no price, is left out; no rows draws nothing.

import type { Section } from '@backgold/content'
import { links, rows, type Link } from '../../../lib/section'
import { formatCents, text } from '../../../lib/format'

const CADENCES =['monthly', 'annual', 'lifetime', 'onetime'] as const
export type Cadence = (typeof CADENCES)[number]

const MODELS = ['free', 'single', 'tiered', 'donation'] as const
export type Model = (typeof MODELS)[number]

/** Each cadence's suffix after a price ("$25/yr"), the suffix as a screen reader says it, and its name on the switch. */
const WORDS: Record<Cadence, { suffix: string; spoken: string; label: string }> = {
  monthly: { suffix: '/mo', spoken: 'a month', label: 'Monthly' },
  annual: { suffix: '/yr', spoken: 'a year', label: 'Annual' },
  lifetime: { suffix: 'once, for life', spoken: 'once, for life', label: 'Life' },
  onetime: { suffix: 'once', spoken: 'once', label: 'One time' },
}

/** What an offer is called when its row has no name: a donation or free program's one offer, or a single plan's. */
const UNNAMED: Record<Model, string> = {
  free: 'Member',
  single: 'Membership',
  tiered: 'Membership',
  donation: 'Supporter',
}

/** The cadence a card leads with: annual, then monthly, lifetime, one time. */
const LEAD: Cadence[] = ['annual', 'monthly', 'lifetime', 'onetime']

export interface Price {
  /** "$25", "$19.71", "$1,000". */
  amount: string
  /** "/yr", "/mo", "once, for life", "once". */
  suffix: string
  /** "a year", "a month", "once, for life", "once": the suffix in words. */
  spoken: string
  /** Whether the suffix is words set apart by a space ("$500 once, for life") rather than a slash. */
  spaced: boolean
}

export interface Offer {
  model: Model
  /** The row's name, or the model's word for an unnamed offer. */
  name: string
  /** The row's own name, when it has one. */
  named: boolean
  symbolic: boolean
  /** Cents at each cadence the offer is sold at; empty for a free one. */
  cents: Partial<Record<Cadence, number>>
  /** The cadences it is sold at, in cadence order; none for a free one. */
  cadences: Cadence[]
  /** Whether its row names a monthly or annual amount, a free tier's 0 cents among them. */
  recurring: boolean
  /** What this offer includes, in its row's order. */
  benefits: string[]
  /** Whether the organization leads with this offer. */
  featured: boolean
  /** The organization's words for the offer it leads with; null on any other. */
  featuredLabel: string | null
}

export interface Membership {
  model: Model
  offers: Offer[]
  /** The cadences any paid offer is sold at, in cadence order; none when every offer is free. */
  cadences: Cadence[]
  /** The one list every offer includes (the first offer's, in its order; [] when none has any), or null when the offers' lists differ. */
  sharedBenefits: string[] | null
  /** The join link (the section's one link), or null when the section has none. */
  join: Link | null
  note: string | null
}

function cents(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null
}

/** Dollars and cents from cents through formatCents: whole dollars as "$25", anything else to the cent ("$19.71"). */
function money(amount: number): string {
  const whole = amount - (amount % 100)
  const dollars = formatCents(whole) ?? ''
  return amount % 100 === 0 ? dollars : `${dollars}.${String(amount % 100).padStart(2, '0')}`
}

/** An amount at a cadence, worded. */
export function price(amount: number, cadence: Cadence): Price {
  const words = WORDS[cadence]
  return { amount: money(amount), suffix: words.suffix, spoken: words.spoken, spaced: !words.suffix.startsWith('/') }
}

/** "Monthly", "Annual", "Life", "One time". */
export function cadenceLabel(cadence: Cadence): string {
  return WORDS[cadence].label
}

/** The cadence a price leads with among `cadences`; null for none (a free program). */
export function leadCadenceOf(cadences: Cadence[]): Cadence | null {
  return LEAD.find((c) => cadences.includes(c)) ?? null
}

/** The cadences an offer is sold at after the one its card leads with, in cadence order. */
export function otherCadences(offer: Offer): Cadence[] {
  const lead = leadCadenceOf(offer.cadences)
  return offer.cadences.filter((c) => c !== lead)
}

/** A row's benefits, trimmed, blank ones left out. */
function benefitsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.flatMap((item) => text(item)?.trim() ?? []) : []
}

/** A benefit as it is compared: "A Vote " and "a vote" are one benefit. */
const benefitKey = (benefit: string): string => benefit.trim().toLowerCase()

/** Whether an offer includes a benefit. */
export function includesBenefit(offer: Offer, benefit: string): boolean {
  return offer.benefits.some((own) => benefitKey(own) === benefitKey(benefit))
}

/** The first offer's list when every offer includes the same benefits, in any order; else null. */
function sharedBenefitsOf(offers: Offer[]): string[] | null {
  const [first, ...others] = offers
  const same = others.every(
    (offer) => offer.benefits.every((b) => includesBenefit(first, b)) && first.benefits.every((b) => includesBenefit(offer, b)),
  )
  return same ? first.benefits : null
}

/** Every benefit any offer includes, each once, in the order the offers first name them: a comparison's rows. */
export function comparedBenefits(m: Membership): string[] {
  if (m.sharedBenefits) return m.sharedBenefits
  const seen = new Map<string, string>()
  for (const benefit of m.offers.flatMap((o) => o.benefits)) {
    if (!seen.has(benefitKey(benefit))) seen.set(benefitKey(benefit), benefit)
  }
  return [...seen.values()]
}

/** The section's membership program, or null when it has no rows to draw. */
export function membershipOf(section: Section): Membership | null {
  const all = rows(section)
  const model = MODELS.find((m) => m === text(all[0]?.model)?.trim())
  if (!model) return null
  const offers = all.flatMap((row): Offer[] => {
    if (text(row.model)?.trim() !== model) return []
    const priced: Partial<Record<Cadence, number>> = {}
    for (const c of CADENCES) {
      const amount = cents(row[`${c}_cents`])
      if (amount !== null) priced[c] = amount
    }
    const cadences = CADENCES.filter((c) => priced[c] !== undefined)
    if (model === 'free' ? cadences.length > 0 : cadences.length === 0) return []
    const free = cadences.every((c) => priced[c] === 0)
    const name = text(row.name)?.trim() ?? null
    const featured = row.featured === true
    return [
      {
        model,
        name: name ?? UNNAMED[model],
        named: name !== null,
        symbolic: row.symbolic === true,
        cents: free ? {} : priced,
        cadences: free ? [] : cadences,
        recurring: priced.monthly !== undefined || priced.annual !== undefined,
        benefits: benefitsOf(row.benefits),
        featured,
        featuredLabel: featured ? (text(row.featured_label)?.trim() ?? null) : null,
      },
    ]
  })
  if (offers.length === 0) return null
  const [join] = links(section)
  return {
    model,
    offers,
    cadences: CADENCES.filter((c) => offers.some((o) => o.cents[c] !== undefined)),
    sharedBenefits: sharedBenefitsOf(offers),
    join: join ?? null,
    note: text(section.copy.note),
  }
}

/**
 * The card a Tiers layout fills: the offer the organization marked (the first,
 * should several be). With none marked, the one recurring offer (monthly or
 * annual) that is not symbolic when there is exactly one among two or more
 * offers (the program's standing membership beside its symbolic and lifetime
 * ones), else the middle of exactly three (board 05's center card: a row of
 * three has a middle, a wrapped row of more does not), else none.
 */
export function featuredOf(m: Membership): Offer | null {
  const marked = m.offers.find((o) => o.featured)
  if (marked) return marked
  if (m.offers.length < 2) return null
  const standing = m.offers.filter((o) => !o.symbolic && o.recurring)
  if (standing.length === 1) return standing[0]
  return m.offers.length === 3 ? m.offers[1] : null
}

/**
 * The least the program asks at a cadence: the cheapest paid offer sold at it,
 * symbolic or not, since "from" names a floor and the join page sells a
 * symbolic tier at its price like any other. `from` says whether something
 * sold at that cadence costs more, or the amount is a donation's minimum.
 */
export function cheapestAt(m: Membership, cadence: Cadence): { amount: number; from: boolean } | null {
  const amounts = m.offers.flatMap((o) => (o.cents[cadence] === undefined ? [] : [o.cents[cadence]!]))
  if (amounts.length === 0) return null
  const amount = Math.min(...amounts)
  return { amount, from: amounts.some((a) => a !== amount) || m.model === 'donation' }
}
