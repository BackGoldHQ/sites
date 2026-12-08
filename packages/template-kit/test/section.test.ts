// lib/section.ts: the band a section is drawn on, how wide it runs, and its anchor id.
import { describe, expect, it } from 'vitest'
import { anchorIdOf, bandOf, bleedOf } from '../src/lib/section'

describe('bandOf', () => {
  it('is the section band when it is one, else the fallback', () => {
    expect(bandOf({ band: 'tint' } as never)).toBe('tint')
    expect(bandOf({ band: 'neon' } as never)).toBe('plain')
    expect(bandOf({ band: 'neon' } as never, 'contrast')).toBe('contrast')
    expect(bandOf({ band: 'wash' } as never, 'contrast')).toBe('wash')
  })
})

describe('bleedOf', () => {
  it('is full unless the section is contained', () => {
    expect(bleedOf({ bleed: 'contained' } as never)).toBe('contained')
    expect(bleedOf({ bleed: 'full' } as never)).toBe('full')
    expect(bleedOf({ bleed: 'wide' } as never)).toBe('full')
  })
})

describe('anchorIdOf', () => {
  it('is the anchor id the renderer accepts, else undefined', () => {
    expect(anchorIdOf({ options: { anchorId: 'packages-2' } })).toBe('packages-2')
    expect(anchorIdOf({ options: { anchorId: '2packages' } })).toBeUndefined()
    expect(anchorIdOf({ options: { anchorId: 'a b' } })).toBeUndefined()
    expect(anchorIdOf({ options: {} })).toBeUndefined()
  })
})
