// What the kit works out to place a BackGold module, in a frame
// (sections/modules/ModuleFrame.astro) or in the page itself
// (sections/modules/Module.astro): the ground it sits on, its corners, its
// name, and, in the page, the wrapper's look and what a page carries once
// however many modules it holds.
//
// A module in the page takes its look from the `--bg-look-*` properties on
// its wrapper, `.bg-module[data-bg-look]`, which the contract's
// `embedLookCss` writes: the colours a frame there is sent, the corners, and
// the site's own faces, which a frame cannot use. Everything in a look but
// the ground is the site's and the template's, one value for a whole page, so
// the ground names the rule: the wrapper carries it as `data-bg-module-ground`
// and modules on the same ground share one rule.

import { embedLookCss, type SiteModule } from '#contract/content-api'
import type { TemplateConfig } from '../template'
import { SECTION_BANDS, appearanceOf, pageModuleLook, type BrandColors, type ModuleGround, type SectionBand, type SiteThemeLike } from './brand'
import { siteFontStacks } from './fonts'

/** The ground a module sits on: the card colour (the panel band's) in a card, else its section's band, plain for a band BackGold does not name. */
export function moduleGround(band: string, card: boolean): SectionBand {
  if (card) return 'panel'
  return SECTION_BANDS.includes(band as SectionBand) ? (band as SectionBand) : 'plain'
}

/** A module's corners: the template's `frameRadius` when it is a whole number of pixels from 0 to 40, else 12. */
export function moduleRadius(frameRadius: number | undefined): number {
  return typeof frameRadius === 'number' && Number.isInteger(frameRadius) && frameRadius >= 0 && frameRadius <= 40 ? frameRadius : 12
}

/** A module's name as words: a heading's starred word (`*helps*`, a template's marked word) without its stars. */
export function moduleName(title: string): string {
  return title.replace(/\*([^*\n]+)\*/g, '$1')
}

/**
 * Whether BackGold's modules wear the template's own stylesheet
 * (`frameSkin`), in a frame or in the page: never in a whole-site preview,
 * whose host may be the preview address, which serves the Worker nothing but
 * /preview and /_astro/.
 */
export function wearsSkin(template: TemplateConfig | undefined, backgold: App.Locals['backgold']): boolean {
  return !!template?.frameSkin && !(backgold.setup === null && backgold.preview)
}

/** That stylesheet for a module in the page: `page` leaves out the @font-face rules a frame needs, whose faces the page has. */
export const PAGE_SKIN_HREF = '/_backgold/frame.css?page'

/** What a look reads of the site (`/site`'s `site`). */
export interface ModuleSite {
  brand: BrandColors | null
  theme?: SiteThemeLike | null
  style: string | null
}

/** The rule that dresses every module of a page sitting on `ground`. */
export function moduleLookCss(site: ModuleSite, template: TemplateConfig | undefined, ground: ModuleGround): string {
  const mode = appearanceOf(site.style)
  const fonts = siteFontStacks(site.theme ?? undefined, template?.fonts)
  return embedLookCss(
    pageModuleLook(site.brand, ground, mode, site.theme, template?.frameColors ?? null, moduleRadius(template?.frameRadius)),
    `.bg-module[data-bg-module-ground="${ground}"]`,
    { mode, fontBody: fonts.body, fontDisplay: fonts.heading },
  )
}

/** The runtime's config as the text of a JSON script: no `<`, so nothing in it can end the script. */
export function moduleConfigJson(config: SiteModule['runtime']['config']): string {
  return JSON.stringify(config).replace(/</g, '\\u003c')
}

const emitted = new WeakMap<Request, Set<string>>()

/**
 * True the first time a page's render asks for `key`, a page being its
 * request. The caller that is told true draws the thing there and then, so it
 * must put its output in the page.
 */
export function firstInPage(request: Request, key: string): boolean {
  let seen = emitted.get(request)
  if (!seen) emitted.set(request, (seen = new Set()))
  if (seen.has(key)) return false
  seen.add(key)
  return true
}
