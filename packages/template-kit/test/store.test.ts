// The one line that says where an order goes: lib/store.ts, and a listing's page.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { ProductDetail } from '@backgold/content'
import { describe, expect, it } from 'vitest'
import { CONTENT_API_EXAMPLES } from '#contract/content-api-examples'
import ProductPage from '../src/components/store/ProductPage.astro'
import { shipLine } from '../src/lib/store'

describe('shipLine', () => {
  it('says nothing ships for a service, whatever its ship_to', () => {
    for (const ship_to of ['buyer', 'store', 'third_party'] as const) {
      expect(shipLine({ offering_kind: 'service', ships: false, ship_to })).toBe('Nothing ships')
    }
  })

  it('says where any other order goes, and nothing for a download', () => {
    expect(shipLine({ offering_kind: null, ships: true, ship_to: 'buyer' })).toBe('Ships to you')
    expect(shipLine({ offering_kind: null, ships: true, ship_to: 'store' })).toBe('Pick up at the store')
    expect(shipLine({ offering_kind: null, ships: true, ship_to: 'third_party' })).toBe('Ships to a licensed dealer you name at checkout')
    expect(shipLine({ offering_kind: null, ships: false, ship_to: 'buyer' })).toBeNull()
  })
})

describe('ProductPage', () => {
  const example = (CONTENT_API_EXAMPLES.ProductResponse as { product: ProductDetail }).product
  const lineOf = async (over: Partial<ProductDetail>) => {
    const container = await AstroContainer.create()
    const html = await container.renderToString(ProductPage, { props: { product: { ...example, ...over }, siteName: 'Plumb Line Electric' } })
    return /<p class="island-ship"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null
  }

  it('says nothing ships on a service, and where the order goes on any other listing', async () => {
    expect(await lineOf({ offering_kind: 'service', ships: false, ship_to: 'buyer' })).toBe('Nothing ships')
    expect(await lineOf({ offering_kind: null, ships: true, ship_to: 'buyer' })).toBe('Ships to you')
  })
})
