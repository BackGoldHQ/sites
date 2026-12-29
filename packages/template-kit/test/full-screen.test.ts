// lib/full-screen.ts: which messages open and close a petition's street map
// full screen, and what the page is put back to.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FULL_SCREEN_ATTRIBUTE, fullScreenNews, initFullScreen } from '../src/lib/full-screen'

const API = 'https://api.backgold.com'

describe('fullScreenNews', () => {
  it('reads the three messages', () => {
    expect(fullScreenNews({ type: 'givegold:fullscreen', on: true })).toEqual({ on: true })
    expect(fullScreenNews({ type: 'givegold:fullscreen', on: false, to: 'back' })).toEqual({ on: false, to: 'back' })
    expect(fullScreenNews({ type: 'givegold:fullscreen', on: false, to: 'sign', top: 740 })).toEqual({ on: false, to: 'sign', top: 740 })
  })

  it('reads nothing else', () => {
    const type = 'givegold:fullscreen'
    for (const data of [null, 'on', 7, {}, { type: 'givegold:resize', on: true }, { type }, { type, on: 1 }, { type, on: false }, { type, on: false, to: 'sign' }, { type, on: false, to: 'sign', top: '740' }, { type, on: false, to: 'sign', top: Number.NaN }, { type, on: false, to: 'sign', top: -5 }]) {
      expect(fullScreenNews(data), JSON.stringify(data)).toBeNull()
    }
  })
})

/** A stand-in for a frame `docTop` pixels down the page, in its module's box. */
function frameAt(docTop: number, src: string) {
  const attributes = new Set<string>()
  const place = { style: { minHeight: '', removeProperty: (_name: string) => void (place.style.minHeight = '') }, getBoundingClientRect: () => ({ height: 1292 }) }
  const contentWindow = { location: { replace: vi.fn() }, postMessage: vi.fn() }
  return {
    src,
    contentWindow,
    place,
    parentElement: place,
    style: { height: '1300px' },
    full: () => attributes.has(FULL_SCREEN_ATTRIBUTE),
    setAttribute: (name: string) => void attributes.add(name),
    removeAttribute: (name: string) => void attributes.delete(name),
    getBoundingClientRect: () => ({ top: docTop - page.scrollY }),
  }
}

type Frame = ReturnType<typeof frameAt>
type Listener = (event: Record<string, unknown>) => void

/** The page the script runs in: its scroll, its frames and what listens. */
const page = { scrollY: 0, header: null as null | { position: string; offsetHeight: number }, frames: [] as Frame[], on: {} as Record<string, Listener>, scrolls: [] as ScrollToOptions[] }
const ADDRESS = `${API}/embed/petition/lp_petition/Petition-petition?layout=map&fullscreen=1`

const say = (frame: Frame, news: object, origin = API) => page.on.message!({ data: { type: 'givegold:fullscreen', ...news }, source: frame.contentWindow, origin })

describe('initFullScreen', () => {
  let map: Frame
  let other: Frame
  beforeEach(() => {
    map = frameAt(65, ADDRESS)
    other = frameAt(1500, `${API}/embed/form/lp_petition/FormBlock-1?layout=card`)
    Object.assign(page, { scrollY: 333, header: null, frames: [other, map], on: {}, scrolls: [] })
    const listen = (type: string, listener: Listener) => void (page.on[type] = listener)
    vi.stubGlobal('addEventListener', listen)
    vi.stubGlobal('document', { addEventListener: listen, querySelectorAll: () => page.frames, querySelector: () => page.header })
    vi.stubGlobal('getComputedStyle', (el: object) => (el === page.header ? page.header : { scrollMarginTop: '16px' }))
    vi.stubGlobal('scrollX', 0)
    vi.stubGlobal('scrollTo', (to: ScrollToOptions) => {
      page.scrolls.push(to)
      page.scrollY = to.top!
      vi.stubGlobal('scrollY', page.scrollY)
    })
    vi.stubGlobal('scrollY', page.scrollY)
    initFullScreen()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('gives the frame the window, keeps its place in the page, and touches no other frame', () => {
    say(map, { on: true })
    expect(map.full()).toBe(true)
    expect(map.place.style.minHeight).toBe('1292px')
    expect(other.full()).toBe(false)
    expect(other.place.style.minHeight).toBe('')
  })

  it('puts the page back at the scroll position and the height it had', () => {
    say(map, { on: true })
    // Meanwhile the frame reported another height, and the page moved.
    map.style.height = '900px'
    vi.stubGlobal('scrollY', 0)
    say(map, { on: false, to: 'back' })
    expect(map.full()).toBe(false)
    expect(map.style.height).toBe('1300px')
    expect(map.place.style.minHeight).toBe('')
    expect(page.scrolls).toEqual([{ left: 0, top: 333, behavior: 'instant' }])
  })

  it('goes to the sign card, 1rem under the top of the window', () => {
    say(map, { on: true })
    say(map, { on: false, to: 'sign', top: 480 })
    expect(map.full()).toBe(false)
    expect(page.scrolls.at(-1)).toEqual({ left: 0, top: 65 + 480 - 16, behavior: 'instant' })
  })

  it('goes to the sign card under a header that stays in view', () => {
    page.header = { position: 'sticky', offsetHeight: 68 }
    say(map, { on: true })
    say(map, { on: false, to: 'sign', top: 480 })
    expect(page.scrollY).toBe(65 + 480 - 68 - 16)
    page.header = { position: 'relative', offsetHeight: 68 }
    say(map, { on: true })
    say(map, { on: false, to: 'sign', top: 480 })
    expect(page.scrollY).toBe(65 + 480 - 16)
  })

  it('hears only the frame itself, at its own origin, on an address that says the page answers', () => {
    say(map, { on: true }, 'https://evil.example')
    page.on.message!({ data: { type: 'givegold:fullscreen', on: true }, source: {}, origin: API })
    say(other, { on: true })
    expect([map.full(), other.full()]).toEqual([false, false])
  })

  it('closes only for the frame that is open', () => {
    const second = frameAt(3000, ADDRESS)
    page.frames.push(second)
    say(map, { on: true })
    say(second, { on: true })
    say(second, { on: false, to: 'back' })
    expect([map.full(), second.full()]).toEqual([true, false])
    say(map, { on: false, to: 'back' })
    expect(map.full()).toBe(false)
  })

  it('asks the open frame to close when Escape is pressed on the page, and waits for its answer', () => {
    page.on.keydown!({ key: 'Escape' })
    expect(map.contentWindow.postMessage).not.toHaveBeenCalled()
    say(map, { on: true })
    page.on.keydown!({ key: 'a' })
    page.on.keydown!({ key: 'Escape' })
    expect(map.contentWindow.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'givegold:fullscreen', on: false }, API)
    expect(map.full()).toBe(true)
    say(map, { on: false, to: 'back' })
    expect(map.full()).toBe(false)
  })

  it('leaves nothing locked when the page is left, and loads the frame again if the page comes back as it was', () => {
    say(map, { on: true })
    page.on.pagehide!({ persisted: true })
    expect(map.full()).toBe(false)
    expect(page.scrollY).toBe(333)
    page.on.pageshow!({ persisted: true })
    expect(map.contentWindow.location.replace).toHaveBeenCalledExactlyOnceWith(ADDRESS)
    page.on.pagehide!({ persisted: true })
    page.on.pageshow!({ persisted: true })
    expect(map.contentWindow.location.replace).toHaveBeenCalledOnce()
  })

  it('ends when the open frame loads another document, and for no other load', () => {
    page.on.load!({ target: null })
    say(map, { on: true })
    page.on.load!({ target: other })
    expect(map.full()).toBe(true)
    page.on.load!({ target: map })
    expect(map.full()).toBe(false)
  })
})
