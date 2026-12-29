// How far off an event's day is, in the browser and on the server alike: no
// imports, so a page's script carries this and nothing else.

/** A moment in `timeZone` (in UTC for a zone Intl does not know). */
export function zoned(iso: string, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone }).format(new Date(iso))
  } catch {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(iso))
  }
}

/** "in 25 days", "tomorrow" or "today" on the calendar of `timeZone`; null once the day is past. */
export function countdown(startsAt: string, timeZone: string, now: Date): string | null {
  if (Number.isNaN(Date.parse(startsAt))) return null
  const day = (at: string) => Date.parse(zoned(at, timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' }))
  const days = Math.round((day(startsAt) - day(now.toISOString())) / 86_400_000)
  if (days < 0) return null
  return days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`
}
