// lib/bills.ts: the bill reads, and a published bill's answer as the words the bill pages show.
import { describe, expect, it } from 'vitest'
import { BackgoldApiError, type BackgoldContent } from '@backgold/content'
import type { BackgoldLocals } from '@backgold/astro/server'
import { billExample, billWithoutPositionExample, billsExample } from '@backgold/contract/content-api-examples'
import { advocacyEmbedOf, billFollowOf, billKind, billName, billRowView, billSlugOf, citationParts, hearingWords, leadSentences, paragraphsOf, publishedBill, publishedBills, sponsorLine, stageWords, stanceWords, stepView } from '../src/lib/bills'

/** A client whose bill reads answer as given: a value, or an error thrown. */
const clientOf = (answer: unknown): BackgoldContent => {
  const read = async () => {
    if (answer instanceof Error) throw answer
    return answer
  }
  return { bills: read, bill: read } as unknown as BackgoldContent
}
const apiError = (status: number) => new BackgoldApiError(status, status === 404 ? 'NOT_FOUND' : 'UPSTREAM', 'The api answered an error')

describe('the reads', () => {
  it('lists an organization with Bills, even with nothing published, and has no list for one without', async () => {
    expect(await publishedBills(clientOf(billsExample), null)).toBe(billsExample)
    const none = { ...billsExample, bills: [], total: 0 }
    expect(await publishedBills(clientOf(none), null)).toBe(none)
    expect(await publishedBills(clientOf({ bills: [], total: 0, next_cursor: null, legislature: null, session_name: null }), null)).toBeNull()
  })

  it("is null for the api's 404 and throws any other failed read", async () => {
    expect(await publishedBills(clientOf(apiError(404)), null)).toBeNull()
    expect(await publishedBill(clientOf(apiError(404)), '88-hb-41')).toBeNull()
    await expect(publishedBills(clientOf(apiError(502)), null)).rejects.toThrow()
    await expect(publishedBill(clientOf(apiError(502)), '88-hb-41')).rejects.toThrow()
    expect(await publishedBill(clientOf(null), '88-hb-999')).toBeNull()
  })

  it('reads a bill slug off its address only', () => {
    expect(billSlugOf('/bills/88-hb-41')).toBe('88-hb-41')
    expect(billSlugOf('/bills/88-hb-41/')).toBe('88-hb-41')
    expect(billSlugOf('/bills')).toBeNull()
    expect(billSlugOf('/bills/Not_A_Slug')).toBeNull()
    expect(billSlugOf('/bills/88-hb-41/text')).toBeNull()
  })
})

describe('billRowView', () => {
  it('draws a listed bill: its tile, stage, stance and latest action', () => {
    const [supported, bare] = billsExample.bills.map(billRowView)
    expect(supported).toMatchObject({
      href: '/bills/88-hb-41',
      tile: { kind: 'HB', number: '41' },
      title: 'Open county budget hearings',
      stage: 'Committee · Government Oversight',
      stance: 'We support',
      action: 'Referred to Government Oversight · Oct 2, 2026',
    })
    expect(bare).toMatchObject({ stage: 'Floor', stance: null, tile: { kind: 'SB', number: '12' } })
  })

  it('leaves out an action the legislature has not recorded, and an unsafe path falls back to the slug', () => {
    const row = billRowView({ ...billsExample.bills[0]!, latest_action: null, path: 'javascript:alert(1)' })
    expect(row.action).toBeNull()
    expect(row.href).toBe('/bills/88-hb-41')
  })
})

describe('the words of a bill', () => {
  it('names the stage, the kind and the stance', () => {
    expect(stageWords({ label: 'Law', detail: null, step: 5 })).toBe('Law')
    expect(billKind('lower')).toBe('House bill')
    expect(billKind('upper')).toBe('Senate bill')
    expect(billKind(null)).toBe('Bill')
    expect(stanceWords('oppose')).toBe('We oppose')
    expect(stanceWords(null)).toBeNull()
    expect(billName(billExample.bill)).toBe('HB 41: Open county budget hearings')
  })

  it('splits a citation at its number', () => {
    expect(citationParts('HJR 7')).toEqual({ kind: 'HJR', number: '7' })
    expect(citationParts('S.B. 1204')).toEqual({ kind: 'S.B.', number: '1204' })
    expect(citationParts('Budget')).toEqual({ kind: 'Budget', number: null })
  })

  it('says a hearing with its committee, without one, and not at all for none or a day that is not one', () => {
    expect(hearingWords({ date: '2026-10-14', committee: 'Government Oversight' })).toBe('Hearing before Government Oversight, Wednesday, October 14')
    expect(hearingWords({ date: '2026-10-14T09:30:00.000Z', committee: null })).toBe('Hearing Wednesday, October 14')
    expect(hearingWords(null)).toBeNull()
    expect(hearingWords({ date: 'soon', committee: 'Finance' })).toBeNull()
  })

  it('names sponsors by their chamber, never twice', () => {
    expect(sponsorLine(billExample.bill.sponsors)).toBe('Sponsor: Rep. Avery Holm, District 12')
    expect(
      sponsorLine([
        { name: 'Pat Sponsor', party: null, chamber: 'lower', district: '41' },
        { name: 'Rowan Pike', party: null, chamber: 'upper', district: null },
        { name: 'The Rules Committee', party: null, chamber: null, district: null },
      ]),
    ).toBe('Sponsors: Rep. Pat Sponsor, District 41; Sen. Rowan Pike; The Rules Committee')
    expect(sponsorLine([])).toBeNull()
  })

  it('writes each step: a day in words, a committee as sent, "Not yet" ahead, nothing for the current step with no note', () => {
    expect(billExample.bill.steps.map(stepView).map((s) => [s.label, s.state, s.note])).toEqual([
      ['Introduced', 'done', 'Sep 10, 2026'],
      ['Committee', 'current', 'Government Oversight'],
      ['Floor', 'later', 'Not yet'],
      ['Senate', 'later', 'Not yet'],
      ['Governor', 'later', 'Not yet'],
    ])
    expect(stepView(billWithoutPositionExample.bill.steps[2]!)).toMatchObject({ state: 'current', note: '', stateWords: 'Where it stands now' })
  })

  it('splits text into paragraphs and leads a description with a sentence or two', () => {
    expect(paragraphsOf('One.\n\n  Two.  \n\n\n')).toEqual(['One.', 'Two.'])
    expect(paragraphsOf(null)).toEqual([])
    expect(leadSentences('First one. Second one. Third one.')).toBe('First one. Second one.')
    expect(leadSentences('x'.repeat(400))).toHaveLength(298)
  })
})

describe('advocacyEmbedOf', () => {
  it("asks the bill's module for the state's legislators, keeps a level the api names, and is null with no module", () => {
    expect(advocacyEmbedOf(billExample.bill)?.mount).toEqual({ 'data-level': 'state', 'data-bg-advocacy': '', 'data-org': 'pine-valley', 'data-set': 'call-about-hb-41' })
    const named = { advocacy_embed: { iframe: null, script: 'https://api.backgold.com/api/advocacy-pages/embed.js', mount: { 'data-bg-advocacy': '', 'data-level': 'all' } } }
    expect(advocacyEmbedOf(named)?.mount?.['data-level']).toBe('all')
    expect(advocacyEmbedOf(billWithoutPositionExample.bill)).toBeNull()
  })

  it('is null for an embed the page could draw nothing for, so no heading stands over an empty card', () => {
    const mount = { 'data-bg-advocacy': '', 'data-org': 'pine-valley', 'data-set': 'call-about-hb-41' }
    expect(advocacyEmbedOf({ advocacy_embed: { iframe: null, script: 'http://embed.example/a.js', mount } })).toBeNull()
    expect(advocacyEmbedOf({ advocacy_embed: { iframe: null, script: 'https://api.backgold.com/api/advocacy-pages/embed.js' } })).toBeNull()
  })
})

describe('billFollowOf', () => {
  /** `locals.backgold` as far as the Follow card reads it. */
  const locals = (over: Partial<Pick<BackgoldLocals, 'firstParty'>> & { preview?: object }) => ({ setup: null, firstParty: true, ...over }) as unknown as BackgoldLocals

  it("posts to BackGold's follow route on the site's own host, for a first-party site whose organization lets visitors follow", () => {
    expect(billExample.bill.follow).toMatchObject({ open: true, org_id: '6f1c2a9e0b3d4e5f8a7b6c5d4e3f2a1b' })
    expect(billFollowOf(billExample.bill, locals({}))).toEqual({ slug: '88-hb-41', post: '/api/public/bills/6f1c2a9e0b3d4e5f8a7b6c5d4e3f2a1b/follow', challenge: 'https://api.backgold.com/embed/challenge' })
    expect(billFollowOf({ slug: '88-hb-41', follow: { open: true, org_id: 'org a/b', turnstile: null } }, locals({}))?.post).toBe('/api/public/bills/org%20a%2Fb/follow')
  })

  it('has no card while following is off, for an answer that says nothing of it, and for an organization it cannot name', () => {
    expect(billFollowOf(billWithoutPositionExample.bill, locals({}))).toBeNull()
    expect(billFollowOf({ slug: '88-hb-41', follow: { open: false, org_id: 'org_1', turnstile: null } }, locals({}))).toBeNull()
    expect(billFollowOf({ slug: '88-hb-41', follow: { open: true, org_id: ' ', turnstile: null } }, locals({}))).toBeNull()
    expect(billFollowOf({ slug: '88-hb-41' } as unknown as Parameters<typeof billFollowOf>[0], locals({}))).toBeNull()
  })

  it('has no card on a site that reads with a key: the follow route answers the site\'s own host only', () => {
    expect(billFollowOf(billExample.bill, locals({ firstParty: false }))).toBeNull()
  })

  it('draws the card without a form in a whole-site preview', () => {
    expect(billFollowOf(billExample.bill, locals({ preview: { token: 't' } }))).toEqual({ slug: '88-hb-41', post: null, challenge: null })
  })

  it("names the bot check's page where the api runs a check, and none where it runs none or says nothing of one", () => {
    const followed = (turnstile?: unknown) => ({ slug: '88-hb-41', follow: { open: true, org_id: 'org_1', ...(turnstile === undefined ? {} : { turnstile }) } }) as Parameters<typeof billFollowOf>[0]
    expect(billFollowOf(followed({ site_key: '1x00000000000000000000AA', challenge_url: ' https://api.backgold.com/embed/challenge ' }), locals({}))?.challenge).toBe('https://api.backgold.com/embed/challenge')
    expect(billFollowOf(followed(null), locals({}))?.challenge).toBeNull()
    expect(billFollowOf(followed(), locals({}))?.challenge).toBeNull()
    expect(billFollowOf(followed({ site_key: '1x00000000000000000000AA', challenge_url: '' }), locals({}))?.challenge).toBeNull()
    expect(billFollowOf(followed({ site_key: '1x00000000000000000000AA' }), locals({}))?.challenge).toBeNull()
  })
})
