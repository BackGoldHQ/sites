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
