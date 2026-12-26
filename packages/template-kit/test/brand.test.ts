import { describe, expect, it } from 'vitest'
import { brandCss } from '../src/lib/brand'

/** The dark set's value of one custom property, from `brandCss` with the appearance pinned dark. */
function dark(brand: Parameters<typeof brandCss>[0], name: string): string {
  const found = new RegExp(`${name}:(#[0-9a-f]{6})`).exec(brandCss(brand, 'dark'))
  if (!found) throw new Error(`${name} is not in the dark set`)
  return found[1]!
}

function luminance(color: string): number {
  const n = Number.parseInt(color.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const GROUNDS = ['--page', '--band-plain', '--band-tint', '--band-panel', '--band-wash']

describe('the dark palette', () => {
  it('cuts its grounds from the primary when white reads on it', () => {
    const indigo = { primary_color: '#2b2f6b', secondary_color: '#f4efe6', accent_color: '#e8553d' }
    expect(dark(indigo, '--page')).toBe('#12142e')
    expect(dark(indigo, '--band-tint')).toBe('#181a3b')
    expect(dark(indigo, '--band-panel')).toBe('#1c1f47')
    expect(dark(indigo, '--band-wash')).toBe('#1f224d')
    expect(dark(indigo, '--band-brand')).toBe('#383b74')
  })

  it('cuts them from the darker brand colour when the primary is too light for white text', () => {
    const gold = { primary_color: '#ffd100', secondary_color: '#12284c', accent_color: '#007580' }
    expect(dark(gold, '--page')).toBe('#081121')
    expect(dark(gold, '--band-tint')).toBe('#0a162a')
    expect(dark(gold, '--band-panel')).toBe('#0c1a32')
    expect(dark(gold, '--band-wash')).toBe('#0d1d37')
    expect(dark(gold, '--band-brand')).toBe('#203557')
  })

  // Under 0.1, white text stands at 7:1 or better.
  it('keeps every ground dark whatever the brand, two light colours included', () => {
    const brands = [
      { primary_color: '#ffd100', secondary_color: '#12284c', accent_color: '#007580' },
      { primary_color: '#ffd100', secondary_color: '#f4efe6', accent_color: '#007580' },
      { primary_color: '#ffffff', secondary_color: '#ffffff', accent_color: '#ff0000' },
      { primary_color: '#7fd4c1', secondary_color: '#fde68a', accent_color: '#111111' },
    ]
    for (const brand of brands) for (const ground of GROUNDS) expect(luminance(dark(brand, ground)), `${brand.primary_color} ${ground}`).toBeLessThan(0.1)
  })
})

describe('the marker', () => {
  type Brand = NonNullable<Parameters<typeof brandCss>[0]>
  const brandOf = (primary_color: string, secondary_color: string, accent_color: string): Brand => ({ primary_color, secondary_color, accent_color })
  /** `--mark` and `--mark-ink` in one mode's set. */
  const marker = (brand: Brand, mode: 'light' | 'dark', theme: Parameters<typeof brandCss>[3] = null) => {
    const css = brandCss(brand, mode, false, theme)
    return ['--mark', '--mark-ink'].map((name) => new RegExp(`${name}:(#[0-9a-f]{6})`).exec(css)?.[1])
  }
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
    return (hi + 0.05) / (lo + 0.05)
  }

  it('is the more colorful of the primary and the accent, as it is when an ink reads on it', () => {
    expect(marker(brandOf('#e9662a', '#fff1cc', '#8a4a10'), 'light')).toEqual(['#e9662a', '#16191f'])
    expect(marker(brandOf('#cfe4dc', '#ffffff', '#2d6f5e'), 'light')).toEqual(['#2d6f5e', '#ffffff'])
    expect(marker(brandOf('#101010', '#101010', '#ffd60a'), 'dark')).toEqual(['#ffd60a', '#16191f'])
  })

  it('goes toward the tint only until an ink reads on it', () => {
    const brick = brandOf('#1c2b4a', '#f5efe4', '#c9482b')
    expect(marker(brick, 'light')).toEqual(['#d26f55', '#16191f'])
    expect(marker(brick, 'dark')).toEqual(['#c0462b', '#ffffff'])
  })

  it('comes from the theme the site wears, in each mode, and from the brand with none', () => {
    const brand = brandOf('#1c2b4a', '#f5efe4', '#c9482b')
    const base = { bg: '#ffffff', surface: '#ffffff', surface_2: '#eef4f2', ink: '#14201d', line: '#d5dfdc', line_strong: '#b3c4bf', accent_text: '#0b6b57' }
    const night = { bg: '#0c1412', surface: '#13201c', surface_2: '#182823', ink: '#eaf2ef', line: '#24352f', line_strong: '#3a5149', accent_text: '#7fd9c2' }
    // Light: the accent is the more colorful. Dark: the hero ground is.
    const theme = {
      light: { tokens: { ...base, accent_1: '#0f8f74', hero_1: '#1d2b27' } },
      dark: { tokens: { ...night, accent_1: '#8fa39c', hero_1: '#5b21b6' } },
    } as unknown as Parameters<typeof brandCss>[3]
    // Dark ink misses 5:1 on the teal itself, so it goes toward the tint; white reads on the violet as it is.
    expect(marker(brand, 'light', theme)).toEqual(['#309e87', '#16191f'])
    expect(marker(brand, 'dark', theme)).toEqual(['#5b21b6', '#ffffff'])
    for (const mode of ['light', 'dark'] as const) {
      const [mark, ink] = marker(brand, mode, theme)
      expect(contrast(mark!, ink!), mode).toBeGreaterThanOrEqual(5)
    }
    expect(marker(brand, 'light', null)).toEqual(['#d26f55', '#16191f'])
    expect(marker(brand, 'dark', null)).toEqual(['#c0462b', '#ffffff'])
  })

  it('carries its ink at 5:1 whatever the brand is, a tint no ink reads on included', () => {
    const colors = ['#000000', '#ffffff', '#808080', '#ff0000', '#00a000', '#7a7aff', '#ffd100', '#757575']
    const hold = (pair: Array<string | undefined>, name: string) => expect(contrast(pair[0]!, pair[1]!), name).toBeGreaterThanOrEqual(5)
    for (const p of colors) for (const s of colors) for (const a of colors) for (const mode of ['light', 'dark'] as const) hold(marker(brandOf(p, s, a), mode), `${p} ${s} ${a} ${mode}`)
    const gray = '#7c7c7c'
    const tokens = { bg: gray, surface: gray, surface_2: gray, ink: '#000000', line: gray, line_strong: gray, accent_1: gray, accent_text: gray, hero_1: gray }
    const theme = { light: { tokens }, dark: { tokens } } as unknown as Parameters<typeof brandCss>[3]
    hold(marker(brandOf(gray, gray, gray), 'light', theme), 'a mid gray theme')
  })
})
