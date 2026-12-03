// A convention's program as Program, Speakers and Sponsors draw it: a
// session's clock times in the event's zone (UTC without a usable one) and
// the zone's name for the line that says it once a day; a day's anchor on the
// page; the speakers, rooms and tracks a session names; each speaker's
// sessions in program order; a session kind in words where it says something
// the title and track do not; and whole dollars from cents.
import type { ConventionDay, ConventionProgram, ConventionRoom, ConventionSession, ConventionSpeaker, ConventionTrack } from '#contract/content-api'
import { zoneName } from '../../../lib/format'

// One clock formatter per zone, built on first use; null for a zone Intl does not know.
const CLOCKS = new Map<string, Intl.DateTimeFormat | null>()
const UTC_CLOCK = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })

function clockIn(timezone: string | null): Intl.DateTimeFormat | null {
  const zone = timezone?.trim()
  if (!zone) return null
  let clock = CLOCKS.get(zone)
  if (clock === undefined) {
    try {
      clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: zone })
    } catch (err) {
      if (!(err instanceof RangeError)) throw err
      clock = null
    }
    CLOCKS.set(zone, clock)
  }
  return clock
}

/** The program's clock: times in the event's zone and that zone's name ("Central Time"); UTC for no zone or one Intl does not know. */
export function programClock(timezone: string | null): { time: (iso: string) => string | null; zone: string } {
  const zoned = clockIn(timezone)
  const clock = zoned ?? UTC_CLOCK
  const zone = (zoned && zoneName(timezone)) || 'UTC'
  return {
    time(iso) {
      const date = new Date(iso)
      return Number.isNaN(date.getTime()) ? null : clock.format(date)
    },
    zone,
  }
}

/** The id a day's heading carries, which the day strip links to. */
export function dayAnchor(day: ConventionDay): string {
  return `program-${day.date.replace(/[^0-9A-Za-z-]/g, '')}`
}

/** A day's sessions in words: "1 session", "12 sessions". */
export function sessionCount(n: number): string {
  return n === 1 ? '1 session' : `${n} sessions`
}

/** "8 places left", "1 place left", "Full"; null when the session counts no places. */
export function placesLeft(seats: number | null): string | null {
  if (seats === null) return null
  if (seats <= 0) return 'Full'
  return seats === 1 ? '1 place left' : `${seats} places left`
}

/**
 * A session's kind in words, for the kinds that say how a session runs (a
 * meal, a caucus, a committee, a press call, a training); null for the
 * floor's business, a breakout and a social hour, which the title and track
 * already carry.
 */
const KIND_WORDS: Partial<Record<ConventionSession['kind'], string>> = {
  training: 'Training',
  meal: 'Meal',
  caucus: 'Caucus',
  committee: 'Committee',
  press: 'Press',
}
export function kindWords(kind: ConventionSession['kind']): string | null {
  return KIND_WORDS[kind] ?? null
}

/** The rooms, tracks and speakers of a program by id. */
export function programIndex(program: ConventionProgram): {
  rooms: Map<string, ConventionRoom>
  tracks: Map<string, ConventionTrack>
  speakers: Map<string, ConventionSpeaker>
} {
  return {
    rooms: new Map(program.rooms.map((r) => [r.id, r])),
    tracks: new Map(program.tracks.map((t) => [t.id, t])),
    speakers: new Map(program.speakers.map((s) => [s.id, s])),
  }
}

/** The days that hold a session, in the api's order. */
export function daysWithSessions(program: ConventionProgram): ConventionDay[] {
  return program.days.filter((day) => day.sessions.length > 0)
}

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' })

export interface SpeakerSession {
  id: string
  title: string
  /** "Fri" when every day of the program falls on a different weekday, else the day's label ("Fri, Apr 14"). */
  day: string
  /** The start in the event's zone; null when no zone was given (undefined) or the time does not parse. */
  start: string | null
}

/** Each speaker's sessions, by speaker id, in program order; `timezone` undefined leaves the start times out. */
export function sessionsBySpeaker(program: ConventionProgram, timezone: string | null | undefined): Map<string, SpeakerSession[]> {
  const days = daysWithSessions(program)
  const weekdays = days.map((day) => {
    const date = new Date(`${day.date}T12:00:00Z`)
    return Number.isNaN(date.getTime()) ? null : WEEKDAY.format(date)
  })
  const distinct = weekdays.every((w) => w !== null) && new Set(weekdays).size === weekdays.length
  const time = timezone === undefined ? () => null : programClock(timezone).time
  const out = new Map<string, SpeakerSession[]>()
  days.forEach((day, i) => {
    const label = distinct ? weekdays[i]! : day.label
    for (const session of day.sessions) {
      for (const id of session.speaker_ids) {
        const list = out.get(id) ?? []
        list.push({ id: session.id, title: session.title, day: label, start: time(session.starts_at) })
        out.set(id, list)
      }
    }
  })
  return out
}

/** Dollars from cents: 250000 → "$2,500", 2550 → "$25.50". */
export function dollars(cents: number): string {
  const whole = cents % 100 === 0
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100)
}
