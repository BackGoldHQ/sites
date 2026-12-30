// lib/module-runtime.ts: the runtime is asked for once, when a module is
// first wanted, and a send made before it is there is held for it.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startModules } from '../src/lib/module-runtime'

type Listener = (event: { target: unknown; preventDefault(): void }) => void

/** A stand-in for the page: its config script, its listeners, the scripts it was given and the observer over its modules. */
function fakePage({ config = true, focused = false, observer = true } = {}) {
  const listeners = new Map<string, Listener>()
  const scripts: Array<{ src: string; removed: boolean; remove(): void; onload(): void; onerror(): void }> = []
  const module = { closest: (selector: string) => (selector === '.bg-module' ? {} : null) }
  const elsewhere = { closest: () => null }
  const seen = { observed: 0, disconnected: false, margin: '', cross: (_isIntersecting: boolean) => {} }
  vi.stubGlobal('document', {
    getElementById: () => (config ? { getAttribute: () => '/lp-runtime/9f2c.js' } : null),
    createElement: () => {
      const script = { src: '', removed: false, remove: () => void (script.removed = true), onload: () => {}, onerror: () => {} }
      return script
    },
    head: { append: (script: (typeof scripts)[number]) => void scripts.push(script) },
    activeElement: focused ? module : elsewhere,
    querySelectorAll: () => [module, module],
    addEventListener: (type: string, listener: Listener) => void listeners.set(type, listener),
    removeEventListener: (type: string) => void listeners.delete(type),
  })
  vi.stubGlobal(
    'IntersectionObserver',
    observer
      ? class {
          constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void, options: { rootMargin: string }) {
            seen.margin = options.rootMargin
            seen.cross = (isIntersecting) => callback([{ isIntersecting }])
          }
          observe() {
            seen.observed++
          }
          disconnect() {
            seen.disconnected = true
          }
        }
      : undefined,
  )
  const fire = (type: string, target: unknown) => {
    const event = { target, preventDefault: vi.fn() }
    listeners.get(type)?.(event)
    return event
  }
  return { listeners, scripts, seen, module, elsewhere, fire }
}

/** A form's attributes, as its markup gives them. */
const attributes = (given: Record<string, string>) => ({ getAttribute: (name: string) => given[name] ?? null })

afterEach(() => vi.unstubAllGlobals())

describe('startModules', () => {
  it('asks for nothing until a module nears the viewport, then once', () => {
    const { scripts, seen } = fakePage()
    startModules()
    seen.cross(false)
    expect(seen).toMatchObject({ observed: 2, margin: '800px 0px' })
    expect(scripts).toHaveLength(0)
    seen.cross(true)
    seen.cross(true)
    expect(scripts.map((script) => script.src)).toEqual(['/lp-runtime/9f2c.js'])
  })

  it.each(['focusin', 'pointerover'])('loads on %s in a module and nowhere else', (type) => {
    const { scripts, fire, module, elsewhere } = fakePage()
    startModules()
    fire(type, elsewhere)
    expect(scripts).toHaveLength(0)
    fire(type, module)
    fire(type, module)
    expect(scripts).toHaveLength(1)
  })

  it('loads at once for a module already focused, and where nothing can watch the viewport', () => {
    const focused = fakePage({ focused: true })
    startModules()
    expect(focused.scripts).toHaveLength(1)
    const old = fakePage({ observer: false })
    startModules()
    expect(old.scripts).toHaveLength(1)
  })

  it('holds a send in a module until the runtime is there, then makes it, and leaves every other form alone', () => {
    const { scripts, seen, listeners, fire, module, elsewhere } = fakePage()
    startModules()
    expect(fire('submit', elsewhere).preventDefault).not.toHaveBeenCalled()
    const form = { ...module, ...attributes({ method: 'post' }), isConnected: true, requestSubmit: vi.fn() }
    expect(fire('submit', form).preventDefault).toHaveBeenCalledOnce()
    expect(form.requestSubmit).not.toHaveBeenCalled()
    scripts[0]!.onload()
    expect(form.requestSubmit).toHaveBeenCalledOnce()
    expect(listeners.size).toBe(0)
    expect(seen.disconnected).toBe(true)
  })

  it('lets the browser send a form that posts to an address of its own, once', () => {
    const { scripts, fire, module } = fakePage()
    startModules()
    const form = { ...module, ...attributes({ method: 'post', action: '/volunteer/cancel/tok_1' }), isConnected: true, requestSubmit: vi.fn() }
    expect(fire('submit', form).preventDefault).not.toHaveBeenCalled()
    fire('focusin', form)
    scripts[0]!.onload()
    expect(form.requestSubmit).not.toHaveBeenCalled()
  })

  it('holds a form with an address but no post, whose answers would be in the address', () => {
    const { fire, module } = fakePage()
    startModules()
    expect(fire('submit', { ...module, ...attributes({ action: '/somewhere' }) }).preventDefault).toHaveBeenCalledOnce()
  })

  it('asks again after a load that failed', () => {
    const { scripts, fire, module } = fakePage()
    startModules()
    fire('focusin', module)
    scripts[0]!.onerror()
    expect(scripts[0]!.removed).toBe(true)
    fire('focusin', module)
    expect(scripts).toHaveLength(2)
  })

  it('keeps a send through a load that failed, and makes it once when a later load is there', () => {
    const { scripts, fire, module } = fakePage()
    startModules()
    const form = { ...module, ...attributes({ method: 'post' }), isConnected: true, requestSubmit: vi.fn() }
    fire('submit', form)
    scripts[0]!.onerror()
    expect(form.requestSubmit).not.toHaveBeenCalled()
    fire('pointerover', module)
    expect(scripts).toHaveLength(2)
    scripts[1]!.onload()
    expect(form.requestSubmit).toHaveBeenCalledOnce()
  })

  it('makes every held send again, each once, and none for a form that has left the page', () => {
    const { scripts, fire, module } = fakePage()
    startModules()
    const form = (isConnected = true) => ({ ...module, ...attributes({ method: 'post' }), isConnected, requestSubmit: vi.fn() })
    const [first, second, gone] = [form(), form(), form(false)]
    for (const sent of [first, second, first, gone]) expect(fire('submit', sent).preventDefault).toHaveBeenCalledOnce()
    expect(scripts).toHaveLength(1)
    scripts[0]!.onload()
    expect(first.requestSubmit).toHaveBeenCalledOnce()
    expect(second.requestSubmit).toHaveBeenCalledOnce()
    expect(gone.requestSubmit).not.toHaveBeenCalled()
  })

  it('does nothing on a page with no module', () => {
    const { listeners, seen } = fakePage({ config: false })
    startModules()
    expect([listeners.size, seen.observed]).toEqual([0, 0])
  })
})
