// Where a visitor's browser asks BackGold for a meeting type's open times.
// They move as people book, so they are never part of the page the site
// serves (and keeps in its cache): the page's script asks once it is open.
//
// On BackGold hosting (`locals.backgold.firstParty`) that is a path on the
// site's own host, which BackGold answers there with no key. On a Cloudflare
// account of your own it is BackGold's address, asked with the publishable
// key, which only reads what the public site already shows. A secret key is
// never handed to a page.

import { env } from 'cloudflare:workers'

const PATH = '/api/content/v1/booking/live'
const PUBLISHABLE_KEY = /^bg_site_pk_[A-Za-z0-9]+$/
const DEFAULT_API_ORIGIN = 'https://api.backgold.com'

const trimmed = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

export interface LiveSource {
  url: string
  /** The key the browser sends; undefined where none is sent. */
  key: string | undefined
}

/** Where to ask for open times; null when there is nothing to ask with, and in a whole-site preview. */
export function openTimesSource(locals: App.Locals): LiveSource | null {
  const bg = locals.backgold
  if (bg.setup !== null || bg.preview) return null
  if (bg.firstParty) return { url: PATH, key: undefined }
  const key = trimmed(env.BACKGOLD_SITE_KEY)
  if (!PUBLISHABLE_KEY.test(key)) return null
  const origin = trimmed(env.BACKGOLD_API_ORIGIN) || DEFAULT_API_ORIGIN
  return { url: `${origin.replace(/\/+$/, '')}${PATH}`, key }
}
