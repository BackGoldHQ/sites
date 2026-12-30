// The browser's side of a page that holds BackGold modules
// (sections/modules/ModuleRuntime.astro): it loads BackGold's runtime, the
// script that runs every module on the page, once, when the first of them is
// wanted: one comes within NEAR of the viewport, takes focus, or has a
// pointer over it. The runtime reads its config from the page and finds the
// modules itself.
//
// A form sent before the runtime is there would leave the page, some with
// their answers in its address, so the send is held, and made again once the
// runtime has the form: each form's, once, however many loads it takes. A form that says where it goes (`method="post"` and an
// `action`: a donor's missing details, a shift's cancel) needs no runtime, so
// the browser sends it. A runtime that fails to load is asked for again at
// the next of those moments.

/** The id the runtime reads its page-level config from. */
export const MODULE_CONFIG_ID = '__gg-config'

/** How far outside the viewport a module starts the load: about a screen. */
const NEAR = '800px 0px'
const MODULE = '.bg-module'

/** A plain form with an address of its own to post to. Read from its attributes: a field named `action` or `method` hides the form's property. */
const sendsItself = (form: HTMLFormElement): boolean => form.getAttribute('method')?.toLowerCase() === 'post' && !!form.getAttribute('action')

/** Waits for the page's modules to be wanted. Called once, by the page's one ModuleRuntime. */
export function startModules(): void {
  const src = document.getElementById(MODULE_CONFIG_ID)?.getAttribute('data-bg-runtime')
  if (!src) return
  let loading = false
  const held = new Set<HTMLFormElement>()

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
      for (const form of held) if (form.isConnected) form.requestSubmit()
      held.clear()
    }
    script.onerror = () => {
      script.remove()
      loading = false
    }
    document.head.append(script)
  }
  const wanted = (event: Event): void => {
    if (inModule(event.target)) load()
  }
  const hold = (event: Event): void => {
    if (!inModule(event.target)) return
    const form = event.target as HTMLFormElement
    if (sendsItself(form)) return
    event.preventDefault()
    held.add(form)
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
