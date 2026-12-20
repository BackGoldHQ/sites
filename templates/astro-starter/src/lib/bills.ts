// The organization's published bills in the words the bill pages show
// (src/components/BillsList.astro at /bills, src/components/BillPage.astro at
// /bills/<slug>), from the Content API's `bills()` and `bill(slug)`. A bill's
// facts (title, stage, steps, sponsors, summary) are the legislature's as
// ComityNews reports them; its position is the organization's own, and is
// null when it has none. Nothing here adds to what the answer says.

import type { PublicBillRow, PublicBillSponsor, PublicBillStep } from '@backgold/content'

const DAY = /^(\d{4})-(\d{2})-(\d{2})/

/** A calendar day (`2026-10-14`, or a moment's own date) in words; null for anything else. */
export function dayWords(value: string | null | undefined, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }): string | null {
  const m = DAY.exec(value ?? '')
  if (!m) return null
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12))
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
}

/** "Committee · Finance", or the stage's word alone. */
export function stageWords(stage: PublicBillRow['stage']): string {
  return stage.detail ? `${stage.label} · ${stage.detail}` : stage.label
}

/** "House bill", "Senate bill" by the chamber the bill began in, else "Bill". */
export function billKind(chamber: PublicBillRow['chamber']): string {
  return chamber === 'lower' ? 'House bill' : chamber === 'upper' ? 'Senate bill' : 'Bill'
}

/** What the organization says of the bill in the list: "We support", "We oppose"; null with no stance. */
export function stanceWords(stance: PublicBillRow['stance']): string | null {
  return stance === 'support' ? 'We support' : stance === 'oppose' ? 'We oppose' : null
}

/** "Hearing before Finance, Wednesday, December 9", "Hearing Wednesday, December 9"; null with no hearing set. */
export function hearingWords(hearing: PublicBillRow['next_hearing']): string | null {
  const day = dayWords(hearing?.date, { weekday: 'long', month: 'long', day: 'numeric' })
  if (!day) return null
  return hearing?.committee ? `Hearing before ${hearing.committee}, ${day}` : `Hearing ${day}`
}

/** A name that already carries its office ("Rep. Avery Holm", "Senator Pike"). */
const TITLED = /^(rep|sen|representative|senator|delegate|del|assembly\s?member|speaker)\b\.?/i

/** "Sponsor: Rep. Pat Sponsor, District 41"; several are joined with semicolons. Null with none. */
export function sponsorLine(sponsors: PublicBillSponsor[]): string | null {
  if (sponsors.length === 0) return null
  const names = sponsors.map((s) => {
    const office = TITLED.test(s.name.trim()) ? '' : s.chamber === 'lower' ? 'Rep. ' : s.chamber === 'upper' ? 'Sen. ' : ''
    return `${office}${s.name.trim()}${s.district ? `, District ${s.district}` : ''}`
  })
  return `${names.length === 1 ? 'Sponsor' : 'Sponsors'}: ${names.join('; ')}`
}

/** A step's note in words: its day, the committee's name, "Not yet" for a step still ahead, or '' for none. */
export function stepNote(step: PublicBillStep): string {
  if (step.note) return dayWords(step.note) ?? step.note
  return step.state === 'later' ? 'Not yet' : ''
}

/** What a step's state says beside its name. */
export const STEP_STATE_WORDS: Record<PublicBillStep['state'], string> = { done: 'Done', current: 'Now', later: '' }

/** A plank's bearing in a word. */
export const BEARING_WORDS: Record<string, string> = { supports: 'Supports', opposes: 'Opposes', neutral: 'Neutral' }

/** Text as paragraphs: split on blank lines, each trimmed, empties dropped. */
export function paragraphsOf(text: string | null | undefined): string[] {
  return (text ?? '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean)
}

/** The summary's first sentence or two on one line, at most 300 characters: the page's description. */
export function leadSentences(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const sentences = flat.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [flat]
  const lead = sentences.slice(0, 2).map((s) => s.trim()).join(' ') || flat
  return lead.length > 300 ? `${lead.slice(0, 297).trimEnd()}…` : lead
}
