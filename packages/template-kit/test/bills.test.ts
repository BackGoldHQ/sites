// lib/bills.ts: a published bill's answer as the words the bill pages show, and its share section.
import { describe, expect, it } from 'vitest'
import { billExample, billWithoutPositionExample, billsExample } from '@backgold/contract/content-api-examples'
import { advocacyEmbedOf, billKind, billName, billRowView, citationParts, hearingWords, leadSentences, paragraphsOf, shareSection, sponsorLine, stageWords, stanceWords, stepView } from '../src/lib/bills'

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
})

describe('shareSection', () => {
  it("is a Share kit section whose one post is the bill's name and the page's address", () => {
    const section = shareSection(billExample.bill, 'https://pinevalley.example/bills/88-hb-41')
    expect(section.type).toBe('ShareKit')
    expect(section.copy.heading).toBe('Share this bill')
    expect(section.data?.items).toEqual([{ text: 'HB 41: Open county budget hearings\nhttps://pinevalley.example/bills/88-hb-41' }])
    expect(section.links.map((l) => l.label)).toEqual(['Email a friend', 'Post on X', 'Share on Facebook'])
    expect(section.links[0]!.url).toBe('mailto:?subject=HB%2041%3A%20Open%20county%20budget%20hearings&body=HB%2041%3A%20Open%20county%20budget%20hearings%0Ahttps%3A%2F%2Fpinevalley.example%2Fbills%2F88-hb-41')
    expect(section.links[2]!.url).toBe('https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fpinevalley.example%2Fbills%2F88-hb-41')
  })
})
