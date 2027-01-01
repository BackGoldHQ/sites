// The news list's search: the posts, podcasts and videos whose title or
// summary holds the words, read from BackGold's own search.

import type { BackgoldContent, Entry, VisitorOptions } from '@backgold/content'
import { isBlogType } from '@backgold/astro/server'

/** The query name the news list reads. */
export const SEARCH_PARAM = 'q'
/** The shortest and longest search BackGold answers. */
export const SEARCH_MIN = 2
export const SEARCH_MAX = 80

/** The address's search, trimmed; null when it has none of 2 to 80 characters. */
export function searchOf(params: URLSearchParams): string | null {
  const q = params.get(SEARCH_PARAM)?.trim() ?? ''
  const { length } = [...q]
  return length >= SEARCH_MIN && length <= SEARCH_MAX ? q : null
}

/** What matches, newest first: at most 20 of each type, with no later page. */
export async function searchNews(client: BackgoldContent, q: string, visitor?: VisitorOptions): Promise<Entry[]> {
  const { types } = await client.types()
  const pages = await Promise.all(types.filter(isBlogType).map((type) => client.entries(type.key, { ...visitor, q })))
  return pages.flatMap((page) => page?.entries ?? []).sort((a, b) => (b.publish_at ?? '').localeCompare(a.publish_at ?? ''))
}
