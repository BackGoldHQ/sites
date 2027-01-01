// What the three sections around a petition draw, read from their rows: its
// signers by council district (PetitionDistricts), the neighbors who brought
// the most signers (PetitionRecruiters) and the officials who decide
// (PetitionOfficials). Each function answers nothing until BackGold sends
// something to show, and its section then draws nothing.

import type { Section } from '@backgold/content'
import { safeHref } from '@backgold/astro/server'
import { text } from './format'
import { zoned } from './petition-event'
import { linkOf, nested, rows, type Link, type Row } from './section'

/** "3,413". */
const count = (value: number): string => value.toLocaleString('en-US')

const number = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

// ── Signers by district ──

export interface Districts {
  /** Signers who live in one of the districts. */
  placed: string
  /** "of 3,413 live in Pine Valley." */
  sentence: string
  /** Signers who live in none of them; null when there are none. */
  elsewhere: string | null
  /** In the city's order. `bar` is the bar's length against the largest count; null for a district too small to count. */
  rows: { name: string; count: string; bar: string | null }[]
  /** A district is too small to count. */
  anyFew: boolean
}

/**
 * The section's one row: { place: { name }, label_kind, districts: [{ label,
 * count, few }], elsewhere, total }. BackGold sends a district with fewer
 * than ten signers as `few`, with no count: it is said in words, and its bar
 * has no length of its own.
 */
export function districtsOf(section: Section): Districts | null {
  const [row] = rows(section)
  if (!row) return null
  const total = number(row.total)
  const elsewhere = number(row.elsewhere)
  const placed = total - elsewhere
  const districts = nested(row, 'districts').map((district) => ({
    label: String(district.label ?? ''),
    count: district.few !== true && typeof district.count === 'number' ? district.count : null,
  }))
  if (districts.length === 0 || placed <= 0) return null
  const largest = Math.max(1, ...districts.map((district) => district.count ?? 0))
  const kind = row.label_kind === 'ward' ? 'Ward' : 'District'
  const city = text((row.place as Row | null | undefined)?.name) ?? 'the city'
  return {
    placed: count(placed),
    sentence: `of ${count(total)} ${placed === 1 ? 'lives' : 'live'} in ${city}.`,
    elsewhere: elsewhere > 0 ? count(elsewhere) : null,
    rows: districts.map((district) => ({
      name: `${kind} ${district.label}`,
      count: district.count === null ? 'Fewer than 10' : count(district.count),
      bar: district.count === null ? null : `${((district.count / largest) * 100).toFixed(1)}%`,
    })),
    anyFew: districts.some((district) => district.count === null),
  }
}

// ── Top recruiters ──

export interface Recruiter {
  rank: string
  /** As BackGold sends it: "James T.", or "A neighbor" for a signer with no name to show. */
  name: string
  count: string
  noun: 'signer' | 'signers'
}

/** The section's rows, { rank, name, count }, the most signers first. */
export function recruitersOf(section: Section): Recruiter[] {
  return rows(section).flatMap((row) => {
    const name = text(row.name)
    const brought = number(row.count)
    return name && brought >= 1 ? [{ rank: String(row.rank), name, count: count(brought), noun: brought === 1 ? ('signer' as const) : ('signers' as const) }] : []
  })
}

// ── Who decides ──

export interface Standing {
  key: 'supports' | 'opposes' | 'unsaid'
  /** The words after a count of one, and of any other number. */
  one: string
  many: string
  /** The mark's shape, an SVG path on a 24 by 24 square. */
  mark: string
  means: string
}

/** Where an official can stand, in the order the groups are drawn. */
export const STANDINGS: readonly Standing[] = [
  { key: 'supports', one: 'supports', many: 'support', mark: 'M20 6L9 17l-5-5', means: 'Voted for what this petition asks, or said so publicly.' },
  { key: 'opposes', one: 'opposes', many: 'oppose', mark: 'M6 6l12 12M18 6L6 18', means: 'Voted against it, or said so publicly.' },
  { key: 'unsaid', one: 'has not said', many: 'have not said', mark: 'M6 12h12', means: 'We have found no vote and no statement. It is not a mark against anyone.' },
]

export interface Official {
  name: string
  /** Their seat: "District 7", "Mayor". */
  title: string | null
  /** The vote, statement or letter their position rests on; null for an official who has not said. */
  source: Link | null
}

export interface PetitionEvent {
  /** What the organization calls it: "Next hearing". */
  label: string
  name: string
  startsAt: string
  timeZone: string
  /** "Thursday, January 21, 2027 at 1:00 PM CST". */
  when: string
  place: string | null
  href: string | null
}

export interface Officials {
  /** The standings somebody holds, each with who holds it. */
  groups: (Standing & { members: Official[] })[]
  /** The day of the newest position: "Dec 26, 2026". */
  updated: string | null
  /** The organization that marks the positions. */
  markedBy: string | null
  event: PetitionEvent | null
}

function eventOf(row: Row | null | undefined): PetitionEvent | null {
  const name = text(row?.name)
  const startsAt = text(row?.starts_at)
  if (!row || !name || !startsAt || Number.isNaN(Date.parse(startsAt))) return null
  const timeZone = text(row.timezone) ?? 'UTC'
  const day = zoned(startsAt, timeZone, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const time = zoned(startsAt, timeZone, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
  const town = [text(row.city), text(row.state)].filter(Boolean).join(', ')
  return {
    label: text(row.label) ?? 'Coming up',
    name,
    startsAt,
    timeZone,
    when: `${day} at ${time}`,
    place: [text(row.venue_name), town, row.is_online === true ? 'Online' : ''].filter(Boolean).join(' · ') || null,
    href: safeHref(row.page_url),
  }
}

/**
 * The section's one row: { officials: [{ name, title, stance, source_url,
 * source_label, noted_at }], positions: { org_name }, event }. A position is
 * drawn only with the source it rests on; without one the official is listed
 * as not having said.
 */
export function officialsOf(section: Section): Officials | null {
  const [row] = rows(section)
  const officials = row ? nested(row, 'officials').filter((official) => text(official.name)) : []
  if (!row || officials.length === 0) return null
  const placed = officials.map((official) => {
    const source = linkOf(text(official.source_label) ?? 'Source', official.source_url)
    const key = source && (official.stance === 'supports' || official.stance === 'opposes') ? official.stance : 'unsaid'
    return { key, name: String(official.name), title: text(official.title), source: key === 'unsaid' ? null : source }
  })
  const event = row.event as Row | null | undefined
  const newest = officials.map((official) => text(official.noted_at) ?? '').sort().at(-1) ?? ''
  return {
    groups: STANDINGS.map((standing) => ({ ...standing, members: placed.filter((official) => official.key === standing.key) })).filter((group) => group.members.length > 0),
    updated: Number.isNaN(Date.parse(newest)) ? null : zoned(newest, text(event?.timezone) ?? 'UTC', { month: 'short', day: 'numeric', year: 'numeric' }),
    markedBy: text((row.positions as Row | null | undefined)?.org_name),
    event: section.options?.showHearing === false ? null : eventOf(event),
  }
}
