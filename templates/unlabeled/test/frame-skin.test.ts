import { describe, expect, it } from 'vitest'
import { FRAME_SKIN_CSS } from '../src/lib/frame-skin'

/** The selectors of every rule in the skin, comments aside. */
const selectors = [...FRAME_SKIN_CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{(?=[^{}]*\})/g)].map((m) => m[1]!.trim())
/** The rules one root has alone: a frame's own <body>, and the faces a frame cannot use. */
const ALONE = ['html[data-bg-look] body', '.bg-module[data-bg-look] :is(.bg-fr-submit, .bg-fr-secondary, .bg-fr-card-head, .bg-fr-title)']

describe('the frame skin', () => {
  it('writes each rule for a frame and for a module in the page', () => {
    expect(selectors.length).toBeGreaterThan(40)
    expect(selectors).toEqual(expect.arrayContaining(ALONE))
    for (const selector of selectors.filter((s) => !ALONE.includes(s))) {
      const at = selector.indexOf('.bg-module')
      const frame = selector.slice(0, at).trim().replace(/,$/, '')
      expect(selector.slice(at)).toBe(frame.replaceAll('html[data-bg-look]', '.bg-module[data-bg-look]'))
    }
  })
})
