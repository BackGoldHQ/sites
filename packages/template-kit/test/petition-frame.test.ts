// A petition's landing and count open the page their `signPath` names: the
// frame is sent the path only when it is a path on this site, and starts at
// the height of what it will draw. A petition's map says its page answers the
// full-screen button, and starts at the height of the map it draws.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import drive from '../../../templates/petition-drive/template.json'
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
async function drawn(variant: 'landing' | 'count' | 'map', signPath?: unknown, options: Record<string, unknown> = {}) {
  const section = {
    id: 'Petition-home',
    type: 'Petition',
    band: 'plain',
    bleed: 'full',
    variant,
    copy: { heading: 'Add your name' },
    media: {},
    links: [],
    options: signPath === undefined ? options : { ...options, signPath },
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

  it("starts the street map at its own height, and leaves the look to the page's own settings", async () => {
    const { src, height } = await drawn('map', undefined, { mapStyle: 'streets' })
    expect(height).toBe('var(--petition-streets-height)')
    expect([...src.searchParams.keys()].sort()).toEqual(['font', 'fullscreen', 'layout', 'look', 'look_dark', 'radius'])
    expect((await drawn('map', undefined, { mapStyle: 'dots' })).height).toBe('var(--petition-map-height)')
  })

  it('says the page answers the full-screen button on the map alone', async () => {
    expect((await drawn('map')).src.searchParams.get('fullscreen')).toBe('1')
    for (const variant of ['landing', 'count'] as const) expect((await drawn(variant)).src.searchParams.has('fullscreen'), variant).toBe(false)
  })
})

describe("the petition drive's starter", () => {
  it('opens its petition page on the street map', () => {
    const petition = drive.starter.pages.find((page) => page.slug === 'petition')?.sections.find((section) => section.type === 'Petition')
    expect(petition?.variant).toBe('map')
    expect(petition?.options).toMatchObject({ mapStyle: 'streets' })
  })

  it("heads both maps' legend for the cameras it maps, and boxes no words of a heading the organization has yet to write", () => {
    const petitions = drive.starter.pages.flatMap((page) => page.sections).filter((section) => section.type === 'Petition')
    expect(petitions.map((section) => section.variant)).toEqual(['landing', 'map'])
    for (const { copy } of petitions) {
      expect(copy).toMatchObject({ legendHeading: "Who's watching" })
      expect(copy).not.toHaveProperty('emphasis')
    }
  })
})
