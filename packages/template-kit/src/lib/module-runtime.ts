// The browser's side of a page that holds BackGold modules
// (sections/modules/ModuleRuntime.astro): it loads BackGold's runtime, the
// script that runs every module on the page, once, when the first of them is
// wanted: one comes within NEAR of the viewport, takes focus, or has a
// pointer over it. The runtime reads its config from the page and finds the
// modules itself.
//
// A form sent before the runtime is there would leave the page, some with
// their answers in its address, so the send is held, and made again once the
// runtime has the form. A runtime that fails to load is asked for again at
// the next of those moments.

/** The id the runtime reads its page-level config from. */
export const MODULE_CONFIG_ID = '__gg-config'

/** How far outside the viewport a module starts the load: about a screen. */
const NEAR = '800px 0px'
const MODULE = '.bg-module'

/** Waits for the page's modules to be wanted. Called once, by the page's one ModuleRuntime. */
export function startModules(): void {
  const src = document.getElementById(MODULE_CONFIG_ID)?.getAttribute('data-bg-runtime')
  if (!src) return
  let loading = false
  let held: HTMLFormElement | null = null

  const inModule = (target: EventTarget | null): boolean => !!(target as Element | null)?.closest?.(MODULE)

  const load = (): void => {
    if (loading) return
    loading = true
    const script = document.createElement('script')
    script.src = src
    script.onload = () => {
      near?.disconnect()
      document.removeEventListener('focusin', wanted)
      document.removeEventListener('pointerover', wanted)
      document.removeEventListener('submit', hold, true)
      if (held?.isConnected) held.requestSubmit()
    }
    script.onerror = () => {
      script.remove()
      loading = false
      held = null
    }
    document.head.append(script)
  }
  const wanted = (event: Event): void => {
    if (inModule(event.target)) load()
  }
  const hold = (event: Event): void => {
    if (!inModule(event.target)) return
    event.preventDefault()
    held = event.target as HTMLFormElement
    load()
  }

  document.addEventListener('focusin', wanted)
  document.addEventListener('pointerover', wanted)
  document.addEventListener('submit', hold, true)
  const near =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && load(), { rootMargin: NEAR })
      : null
  if (near) for (const module of document.querySelectorAll(MODULE)) near.observe(module)
  if (!near || inModule(document.activeElement)) load()
}
