// The national debt as a DebtClock section counts it, for the browser (no
// imports, so components/sections/DebtClock/Clock.astro's script can carry
// it). The figure is the Treasury's own: Debt to the Penny, Total Public Debt
// Outstanding, one row per business day. A clock reads the latest row and the
// row of a year before it, and counts on from the latest total at the average
// pace between the two; nothing here is typed by anyone or stored anywhere.

/** The dataset's read endpoint (CORS open, no key). */
export const DEBT_TO_THE_PENNY_URL =
  'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny'

/** The dataset's page, for a person: what the source line links to. */
export const DEBT_TO_THE_PENNY_PAGE = 'https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/'

const DAY_MS = 86_400_000

/** The span the pace is averaged over. */
const PACE_DAYS = 365

/** One day's total: the day (YYYY-MM-DD) and the dollars outstanding at its close. */
export interface DebtReading {
  date: string
  amount: number
}

/** The read of the newest row dated `onOrBefore` (YYYY-MM-DD) or earlier; the newest of all when left out. */
export function debtReadUrl(onOrBefore?: string): string {
  const query = ['fields=record_date,tot_pub_debt_out_amt', 'sort=-record_date', 'page[size]=1']
  if (onOrBefore) query.push(`filter=record_date:lte:${onOrBefore}`)
  return `${DEBT_TO_THE_PENNY_URL}?${query.join('&')}`
}

/** The first row of a response as a reading, or null when it has none that reads as a day and a positive total. */
export function debtReading(body: unknown): DebtReading | null {
  const data = (body as { data?: unknown } | null)?.data
  const row: unknown = Array.isArray(data) ? data[0] : null
  if (!row || typeof row !== 'object') return null
  const { record_date: date, tot_pub_debt_out_amt: total } = row as Record<string, unknown>
  const amount = typeof total === 'string' || typeof total === 'number' ? Number(total) : NaN
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(closeOf(date))) return null
  return Number.isFinite(amount) && amount > 0 ? { date, amount } : null
}

/** The moment a day's total stands for: the end of that day, UTC. */
function closeOf(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) + DAY_MS
}

/** The day `PACE_DAYS` before `date`, as YYYY-MM-DD: the row the pace is measured from. */
export function paceStart(date: string): string {
  return new Date(closeOf(date) - (PACE_DAYS + 1) * DAY_MS).toISOString().slice(0, 10)
}

/** Dollars a second between two readings; null when they are not at least a day apart. */
export function debtPace(latest: DebtReading, earlier: DebtReading): number | null {
  const seconds = (closeOf(latest.date) - closeOf(earlier.date)) / 1000
  return seconds >= DAY_MS / 1000 ? (latest.amount - earlier.amount) / seconds : null
}

/** The estimate at `now`: the latest total carried on at `pace` from that day's close. */
export function debtAt(latest: DebtReading, pace: number, now: number): number {
  return latest.amount + pace * Math.max(0, now - closeOf(latest.date)) / 1000
}

const WHOLE = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const TO_THE_PENNY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const DAY = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

/** "$40,849,591,170,710". */
export function wholeDollars(amount: number): string {
  return WHOLE.format(Math.round(amount))
}

/** "Growing about $63,400 every second, the average of the past year." (or "Falling"); null when it is flat. */
export function paceLine(pace: number): string | null {
  const each = Math.round(Math.abs(pace))
  if (each === 0) return null
  return `${pace > 0 ? 'Growing' : 'Falling'} about ${WHOLE.format(each)} every second, the average of the past year.`
}

/** "The Treasury counted $40,849,591,170,710.37 on December 1, 2026; the count since is an estimate." */
export function sourceLine(latest: DebtReading): string {
  return `The Treasury counted ${TO_THE_PENNY.format(latest.amount)} on ${DAY.format(new Date(`${latest.date}T00:00:00Z`))}; the count since is an estimate.`
}
