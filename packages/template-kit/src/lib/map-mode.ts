// Which of a map's two tile styles matches the page around it (src/lib/map-draw.ts).

export type MapMode = 'light' | 'dark'

/**
 * The mode a page is drawn in. Its palette sets `color-scheme` on <html>
 * (lib/brand.ts brandCss) to light or dark, whether the site pins one
 * appearance, opens dark, or follows the visitor's switch and system, so that
 * value decides. A page whose `color-scheme` is neither (a template that sets
 * `light dark`, or none) is read as the mode switch's choice
 * (`data-gg-mode`), else the visitor's system.
 */
export function mapMode(page: { colorScheme: string; chosen: string | null; systemDark: boolean }): MapMode {
  if (page.colorScheme === 'dark' || page.colorScheme === 'light') return page.colorScheme
  if (page.chosen === 'dark' || page.chosen === 'light') return page.chosen
  return page.systemDark ? 'dark' : 'light'
}
