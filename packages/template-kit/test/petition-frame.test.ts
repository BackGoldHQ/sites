// A petition's landing and count open the page their `signPath` names: the
// frame is sent the path only when it is a path on this site, and starts at
// the height of what it will draw.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import { sections } from '../src/components/sections'
import { isSitePath } from '../src/lib/site-path'

const NOT_PATHS = [
  '',
  'petition',
  '//evil.example',
  '/\\evil',
  '/a\\b',
  'https://x',
  'javascript:alert(1)',
  '/a b',
  '/\t/x',
  '/\u0000',
  `/${'a'.repeat(300)}`,
]

describe('a site path', () => {
  it('is one leading slash and nothing that could name another host', () => {
    for (const path of ['/', '/petition', '/a/b?c=d#e', `/${'a'.repeat(299)}`]) expect(isSitePath(path), path).toBe(true)
    for (const value of [...NOT_PATHS, undefined, null, 7, true]) expect(isSitePath(value), String(value)).toBe(false)
  })
})

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

/** `locals.backgold` as far as ModuleFrame reads it: a site pinned dark, with no brand of its own. */
const locals = { backgold: { setup: null, preview: null, siteUrl: null, site: { brand: null, theme: null, style: { appearance: 'dark' } } } } as unknown as App.Locals

/** The Petition's frame address and its starting height, drawn in `variant` with `signPath`. */
async function drawn(variant: 'landing' | 'count' | 'map', signPath?: unknown) {
  const section = {
    id: 'Petition-home',
    type: 'Petition',
    band: 'plain',
    bleed: 'full',
    variant,
    copy: { heading: 'Add your name' },
    media: {},
    links: [],
    options: signPath === undefined ? {} : { signPath },
    embed: { iframe: 'https://api.backgold.com/embed/petition/lp_home/Petition-home', script: 'https://secure.backgold.com/embed.js' },
  } as unknown as Section
  const html = await container.renderToString(sections[`Petition:${variant}`], { props: { section }, locals })
  return {
    src: new URL((/<iframe[^>]* src="([^"]+)"/.exec(html)?.[1] ?? '').replace(/&(amp|#38);/g, '&')),
    height: /--bg-embed-height:([^"]+)"/.exec(html)?.[1],
    edge: html.includes('headed-module-edge'),
  }
}

describe("a petition's frame", () => {
  it.each(['landing', 'count'] as const)("sends %s the page its button opens, and starts it at the hero's height", async (variant) => {
    const { src, height } = await drawn(variant, '/petition')
    expect(src.searchParams.get('layout')).toBe(variant)
    expect(src.searchParams.get('sign_path')).toBe('/petition')
    expect(height).toBe(`var(--petition-${variant}-height)`)
  })

  it.each(['landing', 'count'] as const)('sends %s no other value, and starts it at the height with the form', async (variant) => {
    for (const bad of [undefined, ...NOT_PATHS]) {
      const { src, height } = await drawn(variant, bad)
      expect(src.searchParams.has('sign_path'), String(bad)).toBe(false)
      expect(height).toBe(`var(--petition-${variant}-form-height)`)
    }
  })

  it("draws the map, the petition's own page, edge to edge with no page to open", async () => {
    const { src, height, edge } = await drawn('map', '/petition')
    expect(src.searchParams.get('layout')).toBe('map')
    expect(src.searchParams.has('sign_path')).toBe(false)
    expect(height).toBe('var(--petition-map-height)')
    expect(edge).toBe(true)
  })
})
