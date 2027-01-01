// The store's pages, when nothing the organization published answers the
// address (a page it publishes at `/store` is drawn as that page):
//
// - `/store`: every published listing (src/components/store/StorePage.astro),
//   24 a page with `?cursor=`. An organization with none has no store: null.
// - `/store/departments/<slug>`: one department and everything under it, with
//   its `?attr=<key>:<value>` filters. A department with nothing in it, or
//   that the organization keeps off its store, is null.
// - `/store/<slug>`: one listing (ProductPage.astro).
// - `/collections/<slug>`: one collection (CollectionPage.astro).
//
// A slug BackGold has nothing for, one it refuses, and every address here on
// an api with no catalog, answer null. Every page prints prices and
// availability, which move without a publish: they are read live for each
// view (`liveFigures`, src/lib/store.ts) and the page is never stored.

import { BackgoldApiError, type ProductsResponse } from '@backgold/content'
import { safeSrc } from '@backgold/astro/server'
import CollectionPage from '../../components/store/CollectionPage.astro'
import ProductPage from '../../components/store/ProductPage.astro'
import StorePage from '../../components/store/StorePage.astro'
import { STORE_PATH, attrOf, collectionPath, departmentPath, filtersOf, itemsNow, liveFigures, productJsonLd, productPath, shelfHref, type Filter } from '../store'
import type { RouteAnswer, RouteContext, RouteReader } from './index'

const SHOP_PATH = /^\/store\/?$/
const DEPARTMENT_PATH = /^\/store\/departments\/([A-Za-z0-9_-]{1,200})\/?$/
const PRODUCT_PATH = /^\/store\/([A-Za-z0-9_-]{1,200})\/?$/
const COLLECTION_PATH = /^\/collections\/([A-Za-z0-9_-]{1,200})\/?$/

/** How many listings a page of the store shows. */
const PAGE_SIZE = 24

/** Null for a read the api has no answer for (404), or whose slug or cursor it refuses (400); any other failed read throws. */
function absent(error: unknown): null {
  if (error instanceof BackgoldApiError && (error.status === 404 || error.status === 400)) return null
  throw error
}

async function shelfAnswer({ bg, url, siteName }: RouteContext, slug: string | null): Promise<RouteAnswer | null> {
  const { client } = bg
  const cursor = url.searchParams.get('cursor') || null
  const read = (filters: Filter[]): Promise<ProductsResponse> =>
    client.products({
      limit: PAGE_SIZE,
      ...(slug ? { department: slug } : {}),
      ...(filters.length > 0 ? { attr: attrOf(filters) } : {}),
      ...(cursor ? { cursor } : {}),
    })
  const filters = slug ? filtersOf(url.searchParams) : []
  const shop = await read(filters).catch(absent)
  const department = shop?.departments.find((d) => d.slug === slug && d.count > 0) ?? null
  // The store opens with a listing in it; a department's shelf may be empty under its filters.
  if (!shop || (slug ? !department : shop.products.length === 0)) return null

  const path = slug ? departmentPath(slug) : STORE_PATH
  const [live, areas] = await Promise.all([
    liveFigures(client, shop.products),
    client.areas({ holds: ['store'] }).then((answer) => answer.areas, () => null),
  ])
  return {
    component: StorePage,
    props: {
      shop,
      live,
      department,
      filters,
      siteName,
      first: cursor ? shelfHref(path, filters) : null,
      more: shop.next_cursor ? shelfHref(path, filters, shop.next_cursor) : null,
    },
    head: {
      title: `${department?.label ?? 'Store'} · ${siteName}`,
      description: department ? `${department.label} in the ${siteName} store.` : `Everything in the ${siteName} store.`,
      image: safeSrc(shop.products[0]?.photos[0]?.url) ?? undefined,
      canonicalPath: path,
    },
    areas,
    noStore: true,
    readsQuery: slug ? 'attr,cursor' : 'cursor',
  }
}

async function productAnswer({ bg, siteName }: RouteContext, slug: string): Promise<RouteAnswer | null> {
  const found = await bg.client.product(slug).catch(absent)
  if (!found) return null
  const { product, areas } = found
  const live = await liveFigures(bg.client, [product, ...product.related])
  return {
    component: ProductPage,
    props: { product, live, siteName },
    head: {
      title: `${product.seo.title} · ${siteName}`,
      description: product.seo.description ?? undefined,
      image: safeSrc(product.seo.image_url) ?? undefined,
      canonicalPath: productPath(product.slug),
      jsonLd: [productJsonLd(product, itemsNow(product, live?.get(product.id)), bg.siteUrl)],
    },
    areas,
    noStore: true,
  }
}

async function collectionAnswer({ bg, siteName }: RouteContext, slug: string): Promise<RouteAnswer | null> {
  const found = await bg.client.collection(slug).catch(absent)
  if (!found) return null
  const { collection, areas } = found
  return {
    component: CollectionPage,
    props: { collection, live: await liveFigures(bg.client, collection.products) },
    head: {
      title: `${collection.title} · ${siteName}`,
      description: collection.intro ?? undefined,
      image: safeSrc(collection.cover?.url) ?? undefined,
      canonicalPath: collectionPath(collection.slug),
    },
    areas,
    noStore: true,
  }
}

export const readStore: RouteReader = async (ctx) => {
  if (ctx.resolved.kind !== 'not_found') return null
  if (SHOP_PATH.test(ctx.pathname)) return shelfAnswer(ctx, null)
  const department = DEPARTMENT_PATH.exec(ctx.pathname)?.[1]
  if (department) return shelfAnswer(ctx, department)
  const product = PRODUCT_PATH.exec(ctx.pathname)?.[1]
  if (product) return productAnswer(ctx, product)
  const collection = COLLECTION_PATH.exec(ctx.pathname)?.[1]
  return collection ? collectionAnswer(ctx, collection) : null
}
