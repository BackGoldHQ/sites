// Two modules are one line tall until they have more to show: the events list
// BackGold frames for a section with no events, and the live ticker. Each
// frame wears the site's look and starts at the height of that line.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import type { Section } from '@backgold/content'
import { beforeAll, describe, expect, it } from 'vitest'
import { sections } from '../src/components/sections'

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

/** `locals.backgold` as far as ModuleFrame reads it: a site pinned dark, with no brand of its own. */
const locals = { backgold: { setup: null, preview: null, siteUrl: null, site: { brand: null, theme: null, style: { appearance: 'dark' } } } } as unknown as App.Locals

const draw = (type: 'EventsList' | 'MovementTicker', iframe: string) => {
  const section = {
    id: `${type}-1`,
    type,
    band: 'plain',
    bleed: 'full',
    variant: null,
    copy: { heading: 'Heading' },
    media: {},
    links: [],
    data: { source: 'x', items: [] },
    embed: { iframe, script: 'https://secure.backgold.com/embed.js' },
  } as unknown as Section
  return container.renderToString(sections[type], { props: { section }, locals })
}

const srcOf = (html: string) => new URL((/<iframe[^>]* src="([^"]+)"/.exec(html)?.[1] ?? '').replace(/&(amp|#38);/g, '&'))

describe('a module that is one line tall', () => {
  it("frames the events list in the site's look when a section has no events, starting at one line", async () => {
    const html = await draw('EventsList', 'https://api.backgold.com/embed/events/pine-valley')
    const src = srcOf(html)
    expect(src.origin + src.pathname).toBe('https://api.backgold.com/embed/events/pine-valley')
    expect(src.searchParams.get('layout')).toBe('list')
    expect(src.searchParams.get('look')).toMatch(/^([0-9a-f]{6}\.){10}[0-9a-f]{6}$/)
    expect(src.searchParams.get('radius')).toBe('12')
    expect(src.searchParams.get('font')).toBe('public-sans')
    expect(html).toContain('--bg-embed-height:3.5rem')
  })

  it('starts the live ticker at its one line', async () => {
    const html = await draw('MovementTicker', 'https://api.backgold.com/embed/movement-ticker/lp_home/MovementTicker-1')
    expect(srcOf(html).searchParams.get('layout')).toBe('ticker')
    expect(html).toContain('--bg-embed-height:2.75rem')
  })
})
