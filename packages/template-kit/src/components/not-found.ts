// Which component draws the 404 page's content: the template's own
// (`notFound` in src/template.ts), else the kit's components/NotFound.astro.
// A convention site (`site.event`, lib/convention.ts) always draws the
// kit's, whose one way back is the convention's home: the organization's own
// 404 offers the organization's other pages and calls, which a convention
// site never draws (one event, one call), so it is the same on every template.
import type { BackgoldLocals } from '@backgold/astro/server'
import NotFound from './NotFound.astro'
import { boundSlugOf } from '../lib/convention'
import type { TemplateConfig } from '../template'

export function notFoundLayoutFor(template: TemplateConfig, bg: BackgoldLocals): NonNullable<TemplateConfig['notFound']> {
  const conventionSite = bg.setup === null && boundSlugOf(bg.site) !== null
  return conventionSite ? NotFound : (template.notFound ?? NotFound)
}
