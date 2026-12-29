// sections/modules/Module.astro and lib/module.ts: a BackGold module drawn in
// the page, in the look a frame there is sent, with what the page needs once
// drawn once; and the frame as it is when there is no module.
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { beforeAll, describe, expect, it } from 'vitest'
import { siteModuleExample } from '#contract/content-api-examples'
import Module from '../src/components/sections/modules/Module.astro'
import ModuleFrame from '../src/components/sections/modules/ModuleFrame.astro'
import { SECTION_BANDS, moduleLook, type FrameColorsAdjust, type SiteThemeLike } from '../src/lib/brand'
import { siteFontStacks } from '../src/lib/fonts'
import { firstInPage, moduleConfigJson, moduleGround, moduleLookCss, moduleRadius } from '../src/lib/module'
import type { TemplateConfig } from '../src/template'

const brand = { primary_color: '#2b2f6b', secondary_color: '#f4efe6', accent_color: '#e8553d' }
const style = (appearance: string) => JSON.stringify({ appearance })
const template = { fonts: { heading: 'Bricolage+Grotesque:opsz,wght@12..96,500..800', body: 'Public+Sans:wght@400;700' }, frameRadius: 10 } as unknown as TemplateConfig

/** The colours a rule sets, in the order a frame's `look` lists them. */
const TOKENS = ['ink', 'muted', 'accent', 'link', 'button', 'button-ink', 'button-2', 'button-2-ink', 'surface', 'line', 'line-strong']
const lookOf = (rule: string) => TOKENS.map((token) => new RegExp(`--bg-look-${token}:#([0-9a-f]{6})`).exec(rule)?.[1]).join('.')
/** The bodies of the rules in `css`, in order. */
const rules = (css: string) => [...css.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]!)

describe('moduleLookCss', () => {
  it('gives a module the colours a frame on the same ground is sent, light and dark', () => {
    for (const band of SECTION_BANDS) {
      const css = moduleLookCss({ brand, style: null }, template, band)
      const sent = moduleLook(brand, band, 'auto')
      const [light, system, chosen] = rules(css)
      expect([lookOf(light!), lookOf(system!), lookOf(chosen!)], band).toEqual([sent.look, sent.look_dark, sent.look_dark])
      const wrapper = `.bg-module[data-bg-module-ground="${band}"]`
      expect(css.startsWith(`${wrapper}{`)).toBe(true)
      expect(css).toContain(`@media (prefers-color-scheme:dark){:root:not([data-gg-mode="light"]) ${wrapper}{`)
      expect(css).toContain(`:root[data-gg-mode="dark"] ${wrapper}{`)
    }
  })

  it.each(['light', 'dark'] as const)('writes the one set of a site pinned %s', (mode) => {
    const css = moduleLookCss({ brand, style: style(mode) }, template, 'tint')
    expect(rules(css)).toHaveLength(1)
    expect(lookOf(css)).toBe(moduleLook(brand, 'tint', mode).look)
  })

  it("draws in the template's colours and corners", () => {
    const frameColors: FrameColorsAdjust = (colors, scheme) => ({ ...colors, lineStrong: scheme === 'light' ? '#010203' : '#a0b0c0' })
    const css = moduleLookCss({ brand, style: null }, { ...template, frameColors }, 'panel')
    expect(css).toContain('--bg-look-line-strong:#010203')
    expect(css).toContain('--bg-look-line-strong:#a0b0c0')
    expect(css).toContain('--bg-look-radius:10px')
    expect(moduleLookCss({ brand, style: null }, undefined, 'panel')).toContain('--bg-look-radius:12px')
  })

  it("names the site's own faces, never a variable", () => {
    const css = moduleLookCss({ brand, style: null }, template, 'plain')
    expect(css).toContain("--bg-look-font-body:'Public Sans', system-ui, sans-serif")
    expect(css).toContain("--bg-look-font-display:'Bricolage Grotesque', system-ui, sans-serif")
    expect(css).not.toContain('var(')
  })
})

describe('siteFontStacks', () => {
  const theme = { fonts: { heading: { family: 'Lora', stack: '"Lora", Georgia, serif', source: 'builtin', files: [] }, body: null } } as unknown as SiteThemeLike

  it("is the theme's stack where it has one, else the template's own family", () => {
    expect(siteFontStacks(theme, template.fonts)).toEqual({ heading: '"Lora", Georgia, serif', body: "'Public Sans', system-ui, sans-serif" })
  })

  it('has none for a slot with neither', () => {
    expect(siteFontStacks(theme, undefined)).toEqual({ heading: '"Lora", Georgia, serif', body: undefined })
  })
})

describe('what a module sits on', () => {
  it('is the panel in a card, else the band, plain for one BackGold does not name', () => {
    expect([moduleGround('tint', true), moduleGround('tint', false), moduleGround('neon', false)]).toEqual(['panel', 'tint', 'plain'])
  })

  it("takes the template's radius inside the look's bounds, else 12", () => {
    expect([0, 40, 41, -1, 1.5, undefined].map(moduleRadius)).toEqual([0, 40, 12, 12, 12, 12])
  })
})

describe('once a page', () => {
  it('is true for the first caller of a request, by key', () => {
    const page = new Request('https://pinevalleyliberty.org/')
    expect([firstInPage(page, 'a'), firstInPage(page, 'a'), firstInPage(page, 'b')]).toEqual([true, false, true])
    expect(firstInPage(new Request('https://pinevalleyliberty.org/'), 'a')).toBe(true)
  })

  it('writes a config no value of which can end its script', () => {
    const json = moduleConfigJson({ label: '</script><b>' })
    expect(json).not.toContain('<')
    expect(JSON.parse(json)).toEqual({ label: '</script><b>' })
  })
})

let container: AstroContainer
beforeAll(async () => {
  container = await AstroContainer.create()
})

const locals = { backgold: { setup: null, preview: null, siteUrl: null, site: { brand, theme: null, style: null } }, template } as unknown as App.Locals
const embed = { iframe: 'https://api.backgold.com/f/pg_contact/FormBlock-1', script: 'https://secure.backgold.com/embed.js' }
const props = { embed, band: 'tint', type: 'FormBlock', layout: 'wide', title: 'It *helps*' }
const count = (html: string, part: string) => html.split(part).length - 1

/** The modules of one page, drawn one after another. */
async function page(modules: Array<Record<string, unknown>>, slots: Record<string, string> = {}) {
  const request = new Request('https://pinevalleyliberty.org/contact')
  const drawn = []
  for (const over of modules) drawn.push(await container.renderToString(Module, { props: { ...props, ...over }, slots, locals, request }))
  return drawn
}

describe('a module in the page', () => {
  const module = siteModuleExample

  it('is its markup as BackGold sent it, directly inside the wrapper, with no frame', async () => {
    const [html] = await page([{ module }])
    expect(html).toMatch(/<div class="bg-module" data-bg-look(="[^"]*")? data-bg-look-layout="wide" data-bg-module-ground="tint" role="group" aria-label="It helps"[^>]*><section class="gg-run"/)
    expect(html).toContain(module.html)
    expect(html).not.toContain('<iframe')
    expect(html).not.toContain('module-head')
  })

  it('has its head above it, inside the card', async () => {
    const [html] = await page([{ module, card: true }], { default: '<h3>Ask us</h3>' })
    expect(html).toMatch(/class="module module-card"[^>]*><div class="module-head"[^>]*><h3>Ask us<\/h3><\/div>/)
    expect(html).toContain('data-bg-module-ground="panel"')
  })

  it('carries the stylesheet, the config and the loader once however many modules there are, and one look a ground', async () => {
    const other = { ...module, css: '.other{}', runtime: { src: '/lp-runtime/other.js', config: {} } }
    const drawn = await page([{ module }, { module: other }, { module, card: true }])
    const html = drawn.join('')
    expect(count(html, module.css)).toBe(1)
    expect(html).not.toContain('.other{}')
    expect(count(html, 'id="__gg-config"')).toBe(1)
    expect(count(html, `data-bg-runtime="${module.runtime.src}"`)).toBe(1)
    expect(count(html, '<script type="module"')).toBe(1)
    expect(html).not.toContain(`<script src="${module.runtime.src}"`)
    expect(count(html, 'data-bg-module-look="tint"')).toBe(1)
    expect(count(html, 'data-bg-module-look="panel"')).toBe(1)
    expect(drawn[1]).not.toMatch(/<(style|script)/)
  })
})

describe('no module', () => {
  it.each([
    ['a frame', {}, {}],
    ['a frame in a card under its head', { card: true, class: 'x', height: '20rem' }, { default: '<h3>Ask us</h3>' }],
    ['nothing to frame', { embed: null }, {}],
  ])('draws exactly what ModuleFrame draws: %s', async (_name, over, slots) => {
    const frame = await container.renderToString(ModuleFrame, { props: { ...props, ...over }, slots, locals, request: new Request('https://pinevalleyliberty.org/contact') })
    for (const module of [null, undefined]) {
      const [html] = await page([{ ...over, module }], slots)
      expect(html).toBe(frame)
    }
  })
})
