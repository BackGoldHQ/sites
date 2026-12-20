// What the bill layouts are given, by src/routes/catch-all.astro (the list)
// and src/routes/bill.astro. A template registers its own as 'bills:list'
// and 'bills:detail' in its `entries` (components/entries/index.ts
// billsLayoutFor).

import type { PublicBillsResponse, SiteBillResponse } from '@backgold/content'

export interface BillsListProps {
  /** One page of the published bills, newest action first. */
  bills: PublicBillsResponse
  /** The pager: `first` back to the first page from a later one, `more` on to the next; each null when there is none. */
  pager: { first: string | null; more: string | null }
  /** The organization's name, for the page's words and its empty state. */
  orgName: string
}

export interface BillDetailProps {
  /** The bill, with its legislature and session by name. */
  read: SiteBillResponse
  /** The organization's name, for the position's adopted line. */
  orgName: string
}
