import { describe, expect, it } from 'vitest'
import { mapMode } from '../src/lib/map-mode'

describe('mapMode', () => {
  it('keeps a light map on a site pinned to light, whatever the visitor’s system', () => {
    expect(mapMode({ colorScheme: 'light', chosen: null, systemDark: true })).toBe('light')
  })

  it('keeps a dark map on a page drawn dark, on a light system', () => {
    expect(mapMode({ colorScheme: 'dark', chosen: null, systemDark: false })).toBe('dark')
  })

  it('follows what the page draws over a stale switch value', () => {
    expect(mapMode({ colorScheme: 'light', chosen: 'dark', systemDark: true })).toBe('light')
  })

  it('reads the switch, then the system, on a page whose color-scheme names neither', () => {
    expect(mapMode({ colorScheme: 'light dark', chosen: 'dark', systemDark: false })).toBe('dark')
    expect(mapMode({ colorScheme: 'normal', chosen: null, systemDark: true })).toBe('dark')
    expect(mapMode({ colorScheme: 'normal', chosen: null, systemDark: false })).toBe('light')
  })
})
