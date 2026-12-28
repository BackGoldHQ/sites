import { describe, expect, it } from 'vitest'
import { PREVIEW_FOLLOW_SCRIPT, previewFollow } from '../src/server/render.js'

interface Drawn {
  marker?: boolean
  /** Whether the element has a box. */
  box?: boolean
  top?: number
}

const element = ({ marker = false, box = false, top = 0 }: Drawn) => ({
  hasAttribute: (name: string) => name === 'data-bg-section' && marker,
  getClientRects: () => ({ length: box ? 1 : 0 }),
  getBoundingClientRect: () => ({ top }),
})

/**
 * A stand-in for the preview page, 100px down, under a 32px preview bar: the
 * Hero's marker, a style element, the Hero 600px below the viewport's top, a
 * marker for a section that draws nothing, then Donate's marker and Donate.
 */
function page(hash: string, { framed = true, run = previewFollow }: { framed?: boolean; run?: (win: Window) => void } = {}) {
  const hero = element({ marker: true })
  const empty = element({ marker: true })
  const donate = element({ marker: true })
  const order = [hero, element({}), element({ box: true, top: 600 }), empty, donate, element({ box: true, top: 2400 })]
  const ids: Record<string, unknown> = { 'bg-section-Hero-1': hero, 'bg-section-Empty-1': empty, 'bg-section-Donate-1': donate }
  const listeners: Record<string, Array<() => void>> = {}
  const scrolled: number[] = []
  const posted: unknown[] = []
  const location = { hash }
  const win: Record<string, unknown> = {
    location,
    scrollY: 100,
    scrollTo: (_x: number, y: number) => scrolled.push(y),
    addEventListener: (type: string, listener: () => void) => (listeners[type] ??= []).push(listener),
    document: {
      readyState: 'loading',
      body: {},
      getElementById: (id: string) => ids[id] ?? null,
      querySelector: () => ({ offsetHeight: 32 }),
      createTreeWalker: () => {
        const walker = {
          currentNode: null as unknown,
          nextNode: () => (walker.currentNode = order[order.indexOf(walker.currentNode as (typeof order)[number]) + 1] ?? null),
        }
        return walker
      },
    },
  }
  win.parent = framed ? { postMessage: (data: unknown, target: string) => posted.push([data, target]) } : win
  run(win as unknown as Window)
  const fire = (type: string) => (listeners[type] ?? []).forEach((listener) => listener())
  return { location, scrolled, posted, listeners, fire, win }
}

describe('previewFollow', () => {
  it('puts the section after the marker under the preview bar once the page has loaded', () => {
    const at = page('#bg-section-Hero-1')
    expect(at.scrolled).toEqual([])
    at.fire('load')
    expect(at.scrolled).toEqual([668])
  })

  it('reads the marker id as <Section> writes it', () => {
    const at = page('#bg-section-Donate%201')
    at.fire('load')
    expect(at.scrolled).toEqual([2468])
  })

  it('leaves the page where it is for a section that draws nothing, a marker it does not have and a # of the site’s own', () => {
    for (const hash of ['#bg-section-Empty-1', '#bg-section-Gone-9', '#donate', '', '#%E0%A4%A']) {
      const at = page(hash)
      at.fire('load')
      expect(at.scrolled, hash).toEqual([])
    }
  })

  it('puts the page at the offset after @, with or without a section', () => {
    for (const [hash, y] of [['#bg-section-Hero-1@1240', 1240], ['#@1240', 1240], ['#@0', 0]] as const) {
      const at = page(hash)
      at.fire('load')
      expect(at.scrolled, hash).toEqual([y])
    }
  })

  it('follows the # part each time it changes', () => {
    const at = page('')
    at.fire('load')
    at.location.hash = '#bg-section-Donate-1'
    at.fire('hashchange')
    at.location.hash = '#bg-section-Donate-1@90'
    at.fire('hashchange')
    expect(at.scrolled).toEqual([2468, 90])
  })

  it('tells the frame’s owner how far down it is each time it scrolls, and says nothing unframed', () => {
    const at = page('')
    at.win.scrollY = 412.6
    at.fire('scroll')
    expect(at.posted).toEqual([[{ backgoldPreview: 'place', y: 413 }, '*']])
    expect(page('', { framed: false }).listeners.scroll).toBeUndefined()
  })
})

describe('PREVIEW_FOLLOW_SCRIPT', () => {
  it('is previewFollow as a script that reads nothing but `window`', () => {
    const at = page('#bg-section-Hero-1@75', { run: (win) => new Function('window', PREVIEW_FOLLOW_SCRIPT)(win) })
    at.fire('load')
    expect(at.scrolled).toEqual([75])
    expect(PREVIEW_FOLLOW_SCRIPT).not.toContain('</script')
  })
})
