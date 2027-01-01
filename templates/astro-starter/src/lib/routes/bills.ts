// The organization's published bills.
//
// `/bills` that is no page of the organization's own is the list of the bills
// it has published (src/components/BillsList.astro, the client's `bills()`,
// 25 a page with `?cursor=`). For an organization with Bills and nothing
// published yet, it says so and is not indexed; for one without Bills (the
// answer names no legislature and lists nothing) it answers null. The edge
// cache keys `cursor` only when it is an entry list's, which a bills cursor
// is not, so the list names `cursor` as a query it reads
// (READS_QUERY_HEADER): the stored first page never answers a later one, and
// a later page is never stored.
//
// `/bills/<slug>` is one bill's page (src/components/BillPage.astro, the
// client's `bill(slug)`): its position when it has one, ComityNews's summary,
// where the bill stands, and BackGold's contact-your-legislators module when
// the organization published one for it. A slug with no published bill
// answers null.

import { BackgoldApiError } from '@backgold/content'
import BillPage from '../../components/BillPage.astro'
import BillsList from '../../components/BillsList.astro'
import { leadSentences, paragraphsOf } from '../bills'
import type { RouteAnswer, RouteContext, RouteReader } from './index'

const LIST_PATH = /^\/bills\/?$/
/** `/bills/<slug>`, with the slugs the api gives bills (`136-hb-96`). */
const BILL_PATH = /^\/bills\/([a-z0-9-]{1,100})\/?$/

async function listAnswer({ bg, url, siteName, orgName }: RouteContext): Promise<RouteAnswer | null> {
  const cursor = url.searchParams.get('cursor') || null
  // Null when the api has no such read (a 404); any other failed read throws.
  const bills = await bg.client.bills(cursor ? { cursor } : {}).catch((error: unknown) => {
    if (error instanceof BackgoldApiError && error.status === 404) return null
    throw error
  })
  // An organization without Bills is told no legislature and no bills: it has no list to draw.
  if (!bills || !(bills.total > 0 || bills.bills.length > 0 || bills.legislature !== null)) return null
  return {
    component: BillsList,
    props: { bills, cursor, orgName },
    head: {
      title: `Bills · ${siteName}`,
      description: `Bills before the ${bills.legislature ?? 'legislature'} that ${orgName} follows.`,
      canonicalPath: '/bills',
      ...(bills.bills.length === 0 ? { noindex: true } : {}),
    },
    noStore: cursor !== null,
    readsQuery: 'cursor',
  }
}

async function billAnswer({ bg, siteName, orgName }: RouteContext, slug: string): Promise<RouteAnswer | null> {
  const read = await bg.client.bill(slug)
  if (!read) return null
  const { bill } = read
  return {
    component: BillPage,
    props: { read, orgName },
    head: {
      title: `${bill.citation}: ${bill.title} · ${siteName}`,
      description: paragraphsOf(bill.summary).length > 0 ? leadSentences(bill.summary!) : `${bill.citation}: where it stands in the ${read.legislature ?? 'legislature'}.`,
      canonicalPath: `/bills/${bill.slug}`,
    },
  }
}

export const readBills: RouteReader = async (ctx) => {
  if (ctx.resolved.kind !== 'not_found') return null
  if (LIST_PATH.test(ctx.pathname)) return listAnswer(ctx)
  const slug = BILL_PATH.exec(ctx.pathname)?.[1]
  return slug ? billAnswer(ctx, slug) : null
}
