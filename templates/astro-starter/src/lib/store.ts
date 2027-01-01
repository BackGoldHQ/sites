// What the store's pages share (src/components/store/, src/lib/routes/store.ts):
// the addresses, the catalog's words, the live figures, the filter links, the
// structured data and where the cart checks out.
//
// A price and an availability move without a publish, so they are never taken
// from the catalog reads (`products()`, `product()`, `collection()`), which
// the client keeps under the content version. `liveFigures` asks
// `productsLive({ ids })` while the page is being drawn, every time it is
// viewed, and no store page is kept by any cache. The read happens on the
// server with the site's own client, so it works the same on BackGold hosting
// and on a Cloudflare account of your own, and with scripts off.

import {
  BackgoldApiError,
  type BackgoldContent,
  type ProductDepartment,
  type ProductDetail,
  type ProductFacet,
  type ProductItem,
  type ProductLive,
  type ProductQuestion,
  type ProductSummary,
} from '@backgold/content'
import { doNotStore } from '@backgold/astro/server'
import { formatPrice } from './format'

export const STORE_PATH = '/store'
export const productPath = (slug: string): string => `${STORE_PATH}/${encodeURIComponent(slug)}`
export const departmentPath = (slug: string): string => `${STORE_PATH}/departments/${encodeURIComponent(slug)}`
export const collectionPath = (slug: string): string => `/collections/${encodeURIComponent(slug)}`

/** Whether an address is one of the store's: the header draws its Cart link there. */
export const isStorePath = (pathname: string): boolean => /^\/(store|collections)(\/|$)/.test(pathname)

// ── Live figures ─────────────────────────────────────────────────────────────

export type Availability = ProductSummary['availability']

/** The words for the api's four availability values. It never says how many are left. */
export const AVAILABILITY_WORDS: Record<Availability, string> = {
  in_stock: 'In stock',
  low: 'Only a few left',
  out: 'Sold out',
  preorder: 'Preorder',
}

/** Each listing's live answer by its id; null when the read failed. */
export type LiveFigures = ReadonlyMap<string, ProductLive> | null

/** The most listings one `productsLive` takes. */
const LIVE_IDS_MAX = 50

/**
 * The live price, availability and questions of these listings. A listing the
 * api leaves out is not on sale now. When the read fails the page is still
 * drawn, with no price and no availability rather than old ones.
 */
export async function liveFigures(client: BackgoldContent, products: readonly Pick<ProductSummary, 'id'>[]): Promise<LiveFigures> {
  const ids = [...new Set(products.map((p) => p.id))]
  const batches: string[][] = []
  for (let i = 0; i < ids.length; i += LIVE_IDS_MAX) batches.push(ids.slice(i, i + LIVE_IDS_MAX))
  try {
    const answers = await Promise.all(batches.map((batch) => client.productsLive({ ids: batch })))
    return new Map(answers.flatMap((answer) => answer.products).map((live) => [live.id, live]))
  } catch (error) {
    console.error('The live prices could not be read', error)
    return null
  }
}

/** A listing's items with the price and availability they have now; one the live answer leaves out is not on sale. */
export function itemsNow(product: ProductDetail, live: ProductLive | undefined): ProductItem[] {
  return product.items.flatMap((item) => {
    const now = live?.items.find((i) => i.id === item.id)
    return now ? [{ ...item, ...now }] : []
  })
}

const BEST_FIRST: Availability[] = ['in_stock', 'low', 'preorder', 'out']

/** One line for a whole listing: its price ("From $15" when its items differ) and the best word among its items; null with no item on sale. */
export function summaryNow(items: readonly Pick<ProductItem, 'price_cents' | 'availability'>[]): { price: string | null; availability: Availability } | null {
  if (items.length === 0) return null
  const prices = items.map((i) => i.price_cents)
  const least = Math.min(...prices)
  const price = formatPrice(least)
  return {
    price: least === Math.max(...prices) ? price : `From ${price}`,
    availability: BEST_FIRST.find((word) => items.some((i) => i.availability === word)) ?? 'out',
  }
}

// ── Departments and filters ──────────────────────────────────────────────────

export interface ShelfLink {
  label: string
  href: string
  count: number
  current: boolean
  /** True for a department under a top-level one. */
  under: boolean
}

const byPosition = (a: ProductDepartment, b: ProductDepartment) => a.position - b.position || a.label.localeCompare(b.label)

/**
 * The top-level departments with something published in them and, on a
 * department's page, the way down to it and the departments right under it.
 */
export function departmentLinks(departments: readonly ProductDepartment[], shown: ProductDepartment | null): ShelfLink[] {
  const stocked = departments.filter((d) => d.count > 0)
  const trail: ProductDepartment[] = []
  for (let at = shown; at && !trail.includes(at); at = stocked.find((d) => d.id === trail[0]!.parent_id) ?? null) trail.unshift(at)
  const link = (d: ProductDepartment, under: boolean): ShelfLink => ({ label: d.label, href: departmentPath(d.slug), count: d.count, current: d.id === shown?.id, under })
  return stocked
    .filter((d) => d.parent_id === null)
    .sort(byPosition)
    .flatMap((root) => {
      if (trail[0]?.id !== root.id) return [link(root, false)]
      const below = stocked.filter((d) => d.parent_id === shown!.id).sort(byPosition)
      return [link(root, false), ...[...trail.slice(1), ...below].map((d) => link(d, true))]
    })
}

/** One chosen attribute value, `?attr=<key>:<value>` in a department page's address. */
export interface Filter {
  key: string
  value: string
}

/** What the api takes in an `attr`: a key of this shape, a value this long, this many of them. */
const ATTR_KEY = /^[a-z][a-z0-9_]{0,39}$/
const ATTR_VALUE_MAX = 200
const ATTR_MAX = 20

/** The filters an address names. One the api would refuse, and a repeat, is left out. */
export function filtersOf(params: URLSearchParams): Filter[] {
  const filters: Filter[] = []
  for (const raw of params.getAll('attr')) {
    const colon = raw.indexOf(':')
    const key = raw.slice(0, Math.max(colon, 0))
    const value = raw.slice(colon + 1)
    if (!ATTR_KEY.test(key) || value === '' || value.length > ATTR_VALUE_MAX) continue
    if (!filters.some((f) => f.key === key && f.value === value)) filters.push({ key, value })
  }
  return filters.slice(0, ATTR_MAX)
}

/** The filters as `products({ attr })` takes them: the values of one key together. */
export function attrOf(filters: readonly Filter[]): Record<string, string[]> {
  const attr: Record<string, string[]> = {}
  for (const { key, value } of filters) (attr[key] ??= []).push(value)
  return attr
}

/** A store page's address under these filters, at a later page with a cursor. */
export function shelfHref(path: string, filters: readonly Filter[], cursor: string | null = null): string {
  const query = filters.map((f) => `attr=${encodeURIComponent(f.key)}:${encodeURIComponent(f.value)}`)
  if (cursor) query.push(`cursor=${encodeURIComponent(cursor)}`)
  return query.length > 0 ? `${path}?${query.join('&')}` : path
}

export interface FilterGroup {
  key: string
  label: string
  links: { label: string; href: string; count: number; chosen: boolean }[]
}

/**
 * The filter panel: a group for each facet the api sends, each value a link
 * that turns it on or off and keeps the others. A chosen value that nothing
 * matches any more stays, at 0, so it can be turned off.
 */
export function filterGroups(facets: readonly ProductFacet[], filters: readonly Filter[], path: string): FilterGroup[] {
  return facets.map((facet) => {
    const values = [...facet.values]
    for (const f of filters) if (f.key === facet.key && !values.some((v) => v.value === f.value)) values.push({ value: f.value, count: 0 })
    return {
      key: facet.key,
      label: facet.label,
      links: values.map(({ value, count }) => {
        const others = filters.filter((f) => f.key !== facet.key || f.value !== value)
        const chosen = others.length < filters.length
        const label = facet.kind === 'boolean' ? (value === 'true' ? 'Yes' : 'No') : value
        return { label, count, chosen, href: shelfHref(path, chosen ? others : [...filters, { key: facet.key, value }]) }
      }),
    }
  })
}

// ── A listing's page ─────────────────────────────────────────────────────────

/** An attribute's value as the details show it; null for one left blank. */
export function attributeText(value: ProductDetail['attributes'][number]['value']): string | null {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return (Array.isArray(value) ? value.join(', ') : value)?.trim() || null
}

/** Where the order goes, in one line; null when there is nothing to say (a download). */
export function shipLine(product: Pick<ProductDetail, 'offering_kind' | 'ship_to' | 'ships'>): string | null {
  if (product.offering_kind === 'service') return 'Nothing ships'
  if (product.ship_to === 'store') return 'Pick up at the store'
  if (product.ship_to === 'third_party') return 'Ships to a licensed dealer you name at checkout'
  return product.ships ? 'Ships to you' : null
}

/** Said before the buyer adds a listing that counts as a political contribution (`counts_as_contribution`), and on a shelf that holds one. */
export const contributionLine = (siteName: string): string => `A purchase is a political contribution to ${siteName}.`

/** The related listings under the collection each shares with this one; the rest under "More from the store". */
export function relatedGroups(product: ProductDetail): { title: string; href: string | null; products: ProductSummary[] }[] {
  const rest = new Set(product.related)
  const groups = product.collections.map((collection) => {
    const products = [...rest].filter((other) => other.collections.some((c) => c.slug === collection.slug))
    for (const other of products) rest.delete(other)
    return { title: collection.title, href: collectionPath(collection.slug) as string | null, products }
  })
  return [...groups, { title: 'More from the store', href: null, products: [...rest] }].filter((group) => group.products.length > 0)
}

const SCHEMA_AVAILABILITY: Record<Availability, string> = {
  in_stock: 'https://schema.org/InStock',
  low: 'https://schema.org/LimitedAvailability',
  out: 'https://schema.org/OutOfStock',
  preorder: 'https://schema.org/PreOrder',
}

/** The listing as schema.org Product data, with an Offer for each item at its live price; no offers when none could be read. */
export function productJsonLd(product: ProductDetail, items: readonly ProductItem[], siteUrl: string): object {
  const url = new URL(productPath(product.slug), siteUrl).toString()
  const description = product.seo.description ?? product.short_description
  const sku = product.items.find((i) => i.sku)?.sku
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url,
    ...(description ? { description } : {}),
    ...(product.photos.length > 0 ? { image: product.photos.map((p) => p.url) } : {}),
    ...(sku ? { sku } : {}),
    ...(product.manufacturer ? { brand: { '@type': 'Brand', name: product.manufacturer.name } } : {}),
    ...(product.department.length > 0 ? { category: product.department.map((d) => d.label).join(' > ') } : {}),
    ...(items.length > 0
      ? {
          offers: items.map((item) => ({
            '@type': 'Offer',
            name: item.name,
            ...(item.sku ? { sku: item.sku } : {}),
            ...(item.upc ? { gtin12: item.upc } : {}),
            price: (item.price_cents / 100).toFixed(2),
            priceCurrency: 'USD',
            availability: SCHEMA_AVAILABILITY[item.availability],
            url,
          })),
        }
      : {}),
  }
}

// ── The checkout ─────────────────────────────────────────────────────────────

/** BackGold's checkout for the organization, and the slug the cart is kept under. */
export interface Checkout {
  org: string
  url: string
}

/** The checkout a listing's `buy_url` (`<origin>/s/<org>/<listing>`) belongs to; null for an address of another shape. */
export function checkoutOf(buyUrl: string): Checkout | null {
  if (!URL.canParse(buyUrl)) return null
  const { protocol, origin, pathname } = new URL(buyUrl)
  const org = /^\/s\/([A-Za-z0-9_-]+)\/[^/]+\/?$/.exec(pathname)?.[1]
  return org && /^https?:$/.test(protocol) ? { org, url: `${origin}/s/${org}/checkout` } : null
}

/**
 * The organization's checkout, read off its newest listing; null when it has no
 * store. The header draws no Cart link then, nor when the read fails, and a
 * page drawn after a failed read is not stored. That has to be said before the
 * page's headers are sent, so its route asks (src/pages/[...path].astro), not
 * the layout.
 */
export async function storeCheckout(client: BackgoldContent): Promise<Checkout | null> {
  const shop = await client.products({ limit: 1 }).catch((error: unknown) => {
    // An api with no catalog (a 404) has no store to wait for.
    if (!(error instanceof BackgoldApiError && error.status === 404)) doNotStore()
    return null
  })
  const listing = shop?.products[0]
  return listing ? checkoutOf(listing.buy_url) : null
}

/**
 * The kinds of question this site asks beside Add to cart: a choice, a date
 * or a few words about the item. Contact details and consent are BackGold's
 * to take, so a listing that asks anything else is bought on BackGold's page.
 */
const ASKED_HERE = ['note', 'text', 'textarea', 'select', 'radio', 'checkboxes', 'checkbox', 'date']

export const asksOnlyHere = (questions: readonly ProductQuestion[]): boolean => questions.every((q) => ASKED_HERE.includes(q.type))

/**
 * Each question with the name its answer goes to the checkout under: its
 * label, a repeated label numbered " (2)", " (3)".
 */
export function keyed(questions: readonly ProductQuestion[]): { key: string; question: ProductQuestion }[] {
  const used: string[] = []
  return questions.map((question, i) => {
    const label = question.label || `Question ${i + 1}`
    let key = label
    for (let n = 2; used.includes(key); n++) key = `${label} (${n})`
    used.push(key)
    return { key, question }
  })
}
