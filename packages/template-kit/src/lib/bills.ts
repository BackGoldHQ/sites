// The organization's published bills as the kit's bill pages draw them
// (src/routes/catch-all.astro: `/bills`, the list, and `/bills/<slug>`, one
// bill's page, each only when nothing the organization published answers the
// address first), read from the Content API's `GET /bills` and
// `GET /bills/<slug>`. A bill's facts (its title, stage, steps, sponsors,
// summary) are the legislature's as ComityNews reports them; its position is
// the organization's, and is null when it has none. This module turns those
// answers into the words the pages show: the kind of bill and its session,
// the stage, the hearing, the sponsors and each step's note. It writes
// nothing the answer does not say.
//
// Days the api sends as a calendar day (`2026-10-14`) are said as that day.
// `position.adopted_at` is a moment with no zone to say it in, so the page
// writes its day in UTC and the visitor's browser writes it again in its own
// zone (components/live/LocalTime.astro).

import { BackgoldApiError, type Areas, type BackgoldContent, type PublicBillRow, type PublicBillSponsor, type PublicBillStep, type PublicBillsResponse, type SectionEmbed, type SiteBill, type SiteBillResponse } from '@backgold/content'
import { embedPlan, safeHref, type BackgoldLocals } from '@backgold/astro/server'

export const BILLS_PATH = '/bills'

/**
 * The query name a later page of the list is asked by. The edge cache keys
 * `cursor` only when its value is an entry list's cursor (@backgold/astro's
 * validCursor), which the api's bills cursor is not: the list names it as a
 * query it reads (READS_QUERY_HEADER), so the stored first page never answers
 * a later one, and a later page is never stored.
 */
export const BILLS_CURSOR_PARAM = 'cursor'

/** A bill's own page on this site. */
export const billPath = (slug: string): string => `${BILLS_PATH}/${encodeURIComponent(slug)}`

/** `/bills/<slug>`, with a slug as the api gives a bill one: `<session>-<type>-<number>`, lowercased. */
const BILL_PATH = /^\/bills\/([a-z0-9-]{1,100})\/?$/

/** The slug `/bills/<slug>` names, or null for any other path and for a slug no bill can have. */
export const billSlugOf = (pathname: string): string | null => BILL_PATH.exec(pathname)?.[1] ?? null

/** A read the api has no answer for (a 404): an unknown slug, or an api older than the bills reads. */
const noAnswer = (error: unknown): boolean => error instanceof BackgoldApiError && error.status === 404

/**
 * One page of the published bills, newest action first; `cursor` asks for a
 * later one. Null when the organization has no bills to list a page for: an
 * api with no such read, or an answer that names no legislature and lists
 * nothing, which is what the api sends for an organization without Bills (one
 * with Bills and nothing published yet is told its legislature). Any other
 * failed read throws, as an event's does.
 */
export async function publishedBills(client: BackgoldContent, cursor: string | null): Promise<PublicBillsResponse | null> {
  let page: PublicBillsResponse
  try {
    page = await client.bills(cursor ? { cursor } : {})
  } catch (error) {
    if (noAnswer(error)) return null
    throw error
  }
  return page.total > 0 || page.bills.length > 0 || page.legislature !== null ? page : null
}

/** One published bill; null for a slug the organization has published no bill at. Any other failed read throws. */
export async function publishedBill(client: BackgoldContent, slug: string): Promise<SiteBillResponse | null> {
  try {
    return await client.bill(slug)
  } catch (error) {
    if (noAnswer(error)) return null
    throw error
  }
}

/** The areas of a bill page: those that show on every page and on pages that hold a contact-your-legislator module. Null when the read fails. */
export async function billsAreas(client: BackgoldContent): Promise<Areas | null> {
  try {
    return (await client.areas({ holds: ['advocacy'] })).areas
  } catch {
    return null
  }
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})/

/** A calendar day (`2026-10-14`, or a moment's own date) in words; null for anything else. */
function dayWords(value: string | null | undefined, options: Intl.DateTimeFormatOptions): string | null {
  const m = DAY.exec(value ?? '')
  if (!m) return null
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12))
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
}

const SHORT: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }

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

/** A citation as the list's tile draws it: "HB" over "41". A citation with no number is its own words over nothing. */
export function citationParts(citation: string): { kind: string; number: string | null } {
  const m = /^(.*\S)\s+(\S*\d\S*)$/.exec(citation.trim())
  return m ? { kind: m[1]!, number: m[2]! } : { kind: citation.trim(), number: null }
}

/** One bill as the list draws it. */
export interface BillRowView {
  slug: string
  href: string
  citation: string
  tile: { kind: string; number: string | null }
  title: string
  stage: string
  stance: string | null
  /** "Referred to Government Oversight · Oct 2, 2026"; null when the legislature has recorded no action. */
  action: string | null
}

export function billRowView(row: PublicBillRow): BillRowView {
  const text = row.latest_action?.text.trim() || null
  const at = dayWords(row.latest_action?.at, SHORT)
  return {
    slug: row.slug,
    href: safeHref(row.path) ?? billPath(row.slug),
    citation: row.citation,
    tile: citationParts(row.citation),
    title: row.title,
    stage: stageWords(row.stage),
    stance: stanceWords(row.stance),
    action: text ? [text, at].filter(Boolean).join(' · ') : null,
  }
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

/** What a step's state says to a screen reader, before its note. */
const STEP_STATE_WORDS: Record<PublicBillStep['state'], string> = {
  done: 'Done',
  current: 'Where it stands now',
  later: 'Not reached yet',
}

/** One point of the stage line. */
export interface BillStepView {
  key: string
  label: string
  state: PublicBillStep['state']
  stateWords: string
  /** The step's day in words, the committee's name, "Not yet" for a step still ahead, or '' for none. */
  note: string
}

export function stepView(step: PublicBillStep): BillStepView {
  const note = step.note ? (dayWords(step.note, SHORT) ?? step.note) : step.state === 'later' ? 'Not yet' : ''
  return { key: step.key, label: step.label, state: step.state, stateWords: STEP_STATE_WORDS[step.state] ?? '', note }
}

/** Text as paragraphs: split on blank lines, each trimmed, empties dropped. */
export function paragraphsOf(text: string | null | undefined): string[] {
  return (text ?? '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean)
}

/** A plank's bearing in a word. */
export const BEARING_WORDS: Record<string, string> = { supports: 'Supports', opposes: 'Opposes', neutral: 'Neutral' }

/** The summary's first sentence or two on one line, at most 300 characters: the page's description. */
export function leadSentences(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const sentences = flat.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [flat]
  const lead = sentences.slice(0, 2).map((s) => s.trim()).join(' ') || flat
  return lead.length > 300 ? `${lead.slice(0, 297).trimEnd()}…` : lead
}

/**
 * The bill's contact-your-legislators module as the page places it: the
 * api's embed, asked for the state's legislators alone (`data-level`), as
 * BackGold's own bill page asks its module (a bill here is a state
 * legislature's), unless the api's container already names a level. Null
 * when the organization has published no module for the bill, and when the
 * embed is one `<Embed>` would draw nothing for (embedPlan), so the page
 * never heads an empty card.
 */
export function advocacyEmbedOf(bill: Pick<SiteBill, 'advocacy_embed'>): SectionEmbed | null {
  const embed = bill.advocacy_embed
  if (!embed || embedPlan(embed) === null) return null
  return embed.mount ? { ...embed, mount: { 'data-level': 'state', ...embed.mount } } : embed
}

/** BackGold's public follow route for one organization, as a path on the site's own host. */
const billFollowPath = (orgId: string): string => `/api/public/bills/${encodeURIComponent(orgId)}/follow`

/** "Follow this bill" as the bill's page draws it (components/bills/Follow.astro). */
export interface BillFollowView {
  /** The bill's slug, which the follow names the bill by. */
  slug: string
  /** Where the form's script posts; null in a whole-site preview, where the card says following is not available. */
  post: string | null
  /** The address of BackGold's bot check page, which the form frames for a token to send with the follow; null where the api runs no check, and in a preview. */
  challenge: string | null
}

/**
 * The bill's Follow card, when the page has one: the organization lets
 * visitors follow its bills by email (`follow.open`) and the site is
 * first-party, so its own host answers BackGold's `/api/public/...` routes
 * and the browser posts the follow there, same origin. The follow route
 * answers no other origin, so a site that reads with a key, on a host of its
 * own, draws no card. A whole-site preview draws the card without its form:
 * the preview's host answers no path of the api. Where the api runs a bot
 * check on the follow route (`follow.turnstile`), the card carries the
 * check page's address (`challenge_url`): the key travels with it, and the
 * check page holds it, so the form needs the address alone.
 */
export function billFollowOf(bill: Pick<SiteBill, 'follow' | 'slug'>, bg: BackgoldLocals): BillFollowView | null {
  const follow = bill.follow
  if (!follow || follow.open !== true || typeof follow.org_id !== 'string' || !follow.org_id.trim() || !bg.firstParty) return null
  if (bg.setup === null && !!bg.preview) return { slug: bill.slug, post: null, challenge: null }
  const turnstile = (follow as { turnstile?: { challenge_url?: unknown } | null }).turnstile
  const challenge = typeof turnstile?.challenge_url === 'string' ? turnstile.challenge_url.trim() : ''
  return { slug: bill.slug, post: billFollowPath(follow.org_id.trim()), challenge: challenge || null }
}

/** A bill's name in full: "HB 41: Open county budget hearings". */
export const billName = (bill: Pick<PublicBillRow, 'citation' | 'title'>): string => `${bill.citation}: ${bill.title}`
