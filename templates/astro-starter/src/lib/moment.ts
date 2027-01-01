// A live stream's moments in words. No imports, so LocalTime.astro's script
// carries it to the browser: the server writes a moment in UTC and the
// reader's browser writes it again in its own zone, in the same form.

/** `time`: "7:02 PM CDT". `day`: "Thursday, October 29 at 6:00 PM CDT". */
export type MomentForm = 'time' | 'day'

const FORMS: Record<MomentForm, Intl.DateTimeFormatOptions> = {
  time: { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' },
  day: { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' },
}

/** The moment in `timeZone` (the reader's own when left out); null when the value is not a date. */
export function momentWords(value: string | null | undefined, form: MomentForm, timeZone?: string): string | null {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('en-US', { ...FORMS[form], timeZone }).format(date)
}
