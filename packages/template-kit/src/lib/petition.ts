// What the sections around a petition draw: the petition a page's Petition
// section names, its share pictures, its signers by council district, the
// neighbors who brought the most signers, and the officials who decide. Every
// value is as the Content API sends it (`sections[].data`), read defensively:
// a row without what it needs draws nothing.
import type { Section } from '@backgold/content'
import { safeHref, safeSrc } from '@backgold/astro/server'
import { UNNAMED_RECRUITER, type PetitionDistrictCounts, type PetitionOfficial, type PetitionOfficialsEvent, type PetitionRecruiter, type SectionPetition } from '#contract/content-api'
import { zoned } from './countdown'
import { formatCount, text } from './format'
import { rows } from './section'

/** The petition a Petition section names, or null when BackGold sends none. */
export function petitionOf(section: Pick<Section, 'data'> | undefined): SectionPetition | null {
  const petition = (section?.data as { petition?: SectionPetition | null } | undefined)?.petition
  return petition && typeof petition === 'object' ? petition : null
}

/** The first petition named by the sections of a page (lib/convention.ts pageSectionsOf). */
export function pagePetition(sections: ReadonlyArray<Pick<Section, 'type' | 'data'>>): SectionPetition | null {
  for (const section of sections) {
    const petition = section.type === 'Petition' ? petitionOf(section) : null
    if (petition) return petition
  }
  return null
}

export interface SharePicture {
  format: keyof SectionPetition['share_pictures']
  label: string
  /** "1080 × 1080". */
  size: string
  width: number
  height: number
  src: string
  /** The same picture as a file to keep (`download=1`). */
  download: string
}

const PICTURES = [
  { format: 'square', label: 'Square', width: 1080, height: 1080 },
  { format: 'story', label: 'Story', width: 1080, height: 1920 },
] as const

/** A petition's share picture in each shape BackGold sends an address for. */
export function sharePictures(petition: SectionPetition | null): SharePicture[] {
  return PICTURES.flatMap((shape) => {
    const src = safeSrc(petition?.share_pictures?.[shape.format])
    if (!src || !URL.canParse(src)) return []
    const file = new URL(src)
    file.searchParams.set('download', '1')
    return [{ ...shape, size: `${shape.width} × ${shape.height}`, src, download: file.href }]
  })
}

export interface DistrictsView {
  /** Signers placed in a district. */
  placed: string
  /** "of 3,413 live in San Antonio." */
  sentence: string
  /** Signers in none of the districts; null when there are none. */
  elsewhere: string | null
  /** `bar` is a share of the largest count shown; null for a district under ten, whose mark is one fixed length. */
  rows: { key: string; name: string; count: string; bar: string | null }[]
  anyFew: boolean
}

/** A petition's signers by council district as they read, or null when no signer is in one. */
export function districtsView(section: Section): DistrictsView | null {
  const counts = rows(section)[0] as unknown as PetitionDistrictCounts | undefined
  if (!counts || !Array.isArray(counts.districts) || counts.districts.length === 0) return null
  const placed = counts.total - counts.elsewhere
  if (!(placed > 0)) return null
  const largest = Math.max(1, ...counts.districts.map((district) => district.count ?? 0))
  const kind = counts.label_kind === 'ward' ? 'Ward' : 'District'
  return {
    placed: formatCount(placed),
    sentence: `of ${formatCount(counts.total)} ${placed === 1 ? 'lives' : 'live'} in ${text(counts.place?.name) ?? 'the city'}.`,
    elsewhere: counts.elsewhere > 0 ? formatCount(counts.elsewhere) : null,
    rows: counts.districts.map(({ key, label, count, few }) => ({
      key,
      name: `${kind} ${label}`,
      count: few || count === null ? 'Fewer than 10' : formatCount(count),
      bar: few || count === null ? null : `${((count / largest) * 100).toFixed(1)}%`,
    })),
    anyFew: counts.districts.some((district) => district.few || district.count === null),
  }
}

export interface RecruiterRow {
  /** "01", "10". */
  rank: string
  /** "JT" for "James T."; null for a signer BackGold calls "A neighbor". */
  initials: string | null
  name: string
  count: string
  noun: 'signer' | 'signers'
}

/** The signers whose own link brought the most others, the most first. */
export function recruiterRows(section: Section): RecruiterRow[] {
  return (rows(section) as unknown as PetitionRecruiter[]).flatMap(({ rank, name, count }) => {
    if (!text(name) || typeof count !== 'number' || count < 1) return []
    const letters = name.trim().split(/\s+/).map((word) => [...word][0] ?? '')
    return [
      {
        rank: String(rank).padStart(2, '0'),
        initials: name === UNNAMED_RECRUITER ? null : [letters[0], letters.length > 1 ? letters.at(-1) : ''].join('').toUpperCase(),
        name,
        count: formatCount(count),
        noun: count === 1 ? 'signer' : 'signers',
      },
    ]
  })
}

/** The one row of a PetitionOfficials section. */
interface OfficialsRow {
  officials: PetitionOfficial[]
  /** Who marks the positions; null for a petition that does not name its organization. */
  positions: { org_name: string | null }
  event: PetitionOfficialsEvent | null
}

export type Standing = NonNullable<PetitionOfficial['stance']> | 'unsaid'

/** Where an official can stand, in the order the groups are drawn: the count's words, the mark and what it means. */
export const STANDINGS: ReadonlyArray<{ key: Standing; one: string; many: string; mark: string; means: string }> = [
  { key: 'supports', one: 'supports', many: 'support', mark: 'M20 6L9 17l-5-5', means: 'Voted for what this petition asks, or said so publicly.' },
  { key: 'opposes', one: 'opposes', many: 'oppose', mark: 'M6 6l12 12M18 6L6 18', means: 'Voted against it, or said so publicly.' },
  { key: 'unsaid', one: 'has not said', many: 'have not said', mark: 'M6 12h12', means: 'We have found no vote and no statement. It is not a mark against anyone.' },
]

export interface OfficialsView {
  /** The groups with somebody in them. */
  groups: { key: Standing; count: number; words: string; mark: string; members: { name: string; title: string | null; source: { href: string; label: string } | null }[] }[]
  /** Side by side, or, for one group or a long one, stacked with the officials in columns. */
  stacked: boolean
  /** "Dec 26, 2026": the newest position. */
  updated: string | null
  markedBy: string | null
  event: OfficialsEvent | null
}

export interface OfficialsEvent {
  label: string
  name: string
  month: string
  day: string
  weekday: string
  /** "Thursday, January 21, 2027". */
  date: string
  /** "1:00 PM CST". */
  time: string
  place: string | null
  href: string | null
  startsAt: string
  timeZone: string
}

/** With more than this many in one group, the groups stack and each lists its officials in columns. */
const COLUMN_MAX = 8

function eventOf(event: PetitionOfficialsEvent | null): OfficialsEvent | null {
  if (!event || !text(event.name) || Number.isNaN(Date.parse(event.starts_at))) return null
  const at = (options: Intl.DateTimeFormatOptions) => zoned(event.starts_at, event.timezone, options)
  const town = [text(event.city), text(event.state)].filter(Boolean).join(', ')
  return {
    label: text(event.label) ?? 'Coming up',
    name: event.name,
    month: at({ month: 'short' }),
    day: at({ day: 'numeric' }),
    weekday: at({ weekday: 'short' }),
    date: at({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    time: at({ hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }),
    place: [text(event.venue_name), town, event.is_online ? 'Online' : ''].filter(Boolean).join(' · ') || null,
    href: safeHref(event.page_url),
    startsAt: event.starts_at,
    timeZone: event.timezone,
  }
}

/** Who decides on a petition and where each stands, or null when BackGold sends no officials. */
export function officialsView(section: Section): OfficialsView | null {
  const content = rows(section)[0] as unknown as OfficialsRow | undefined
  const officials = Array.isArray(content?.officials) ? content.officials.filter((official) => text(official?.name)) : []
  if (!content || officials.length === 0) return null
  const members = officials.map((official) => {
    const href = safeHref(official.source_url)
    // A position is drawn only with the source it rests on.
    const key: Standing = href && (official.stance === 'supports' || official.stance === 'opposes') ? official.stance : 'unsaid'
    return { key, noted: official.noted_at, name: official.name, title: text(official.title), source: key !== 'unsaid' && href ? { href, label: text(official.source_label) ?? 'Source' } : null }
  })
  const groups = STANDINGS.flatMap(({ key, one, many, mark }) => {
    const held = members.filter((member) => member.key === key)
    return held.length > 0 ? [{ key, count: held.length, words: held.length === 1 ? one : many, mark, members: held }] : []
  })
  const event = section.options?.showHearing === false ? null : eventOf(content.event)
  const newest = members.reduce((latest, { noted }) => (noted && noted > latest ? noted : latest), '')
  return {
    groups,
    stacked: groups.length === 1 || groups.some((group) => group.count > COLUMN_MAX),
    updated: newest && !Number.isNaN(Date.parse(newest)) ? zoned(newest, content.event?.timezone ?? 'UTC', { month: 'short', day: 'numeric', year: 'numeric' }) : null,
    markedBy: text(content.positions?.org_name),
    event,
  }
}
