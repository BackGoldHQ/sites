// The day of the event a petition sends people to, in the event's own time
// zone. It imports nothing, so the script in PetitionOfficials.astro reads it
// in the browser as the server does here.

/** A moment in `timeZone`, or in UTC for a zone `Intl` does not know. */
export function zoned(at: string, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone }).format(new Date(at))
  } catch {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(at))
  }
}

/** "in 25 days", "tomorrow" or "today" by the calendar of `timeZone`; null once the day is past. */
export function daysUntil(startsAt: string, timeZone: string, now: Date): string | null {
  if (Number.isNaN(Date.parse(startsAt))) return null
  const day = (at: string) => Date.parse(zoned(at, timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' }))
  const days = Math.round((day(startsAt) - day(now.toISOString())) / 86_400_000)
  if (days < 0) return null
  return days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`
}
