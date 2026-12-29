// A petition's street map opened full screen. BackGold's petition frame shows
// its full-screen button only when its address carries `fullscreen=1`, which
// the kit's Map layout adds (components/sections/Petition/map.astro) beside
// this answer to the messages the button posts:
//
//   { type: 'givegold:fullscreen', on: true }
//     the frame fills the window over the page, whose scroll is locked;
//   { type: 'givegold:fullscreen', on: false, to: 'back' }
//     the page is as it was, at the scroll position it had;
//   { type: 'givegold:fullscreen', on: false, to: 'sign', top: 740 }
//     the page is as it was, scrolled to the sign card, `top` pixels down the
//     frame's document.
//
// Escape pressed on the page, outside the frame, asks the frame to close with
// `{ type: 'givegold:fullscreen', on: false }`; it answers with `to: 'back'`.
//
// `data-bg-full-screen` on the frame is the whole state: styles/site.css
// places the frame and locks the page while it is there, so taking it off
// undoes both. As with the frame's height (@backgold/astro's Embed), a message
// counts only from the frame itself, at the frame's own origin.

export const FULL_SCREEN_ATTRIBUTE = 'data-bg-full-screen'

export type FullScreenNews = { on: true } | { on: false; to: 'back' } | { on: false; to: 'sign'; top: number }

/** What a message says about the full screen, or null when it is not such a message. */
export function fullScreenNews(data: unknown): FullScreenNews | null {
  if (!data || typeof data !== 'object') return null
  const { type, on, to, top } = data as Record<string, unknown>
  if (type !== 'givegold:fullscreen') return null
  if (on === true) return { on }
  if (on !== false) return null
  if (to === 'back') return { on, to }
  return to === 'sign' && typeof top === 'number' && Number.isFinite(top) && top >= 0 ? { on, to, top } : null
}

/** The origin of a frame whose address says this page answers its full-screen button, else null. */
function answeredOrigin(frame: HTMLIFrameElement): string | null {
  try {
    const url = new URL(frame.src)
    return url.searchParams.get('fullscreen') === '1' ? url.origin : null
  } catch {
    return null
  }
}

/** The height of a site header that stays at the top of the window as the page scrolls; 0 for one that scrolls away. */
function pinnedHeader(): number {
  const header = document.querySelector<HTMLElement>('.site-header')
  return header && ['sticky', 'fixed'].includes(getComputedStyle(header).position) ? header.offsetHeight : 0
}

/** Scroll the page to a petition frame's sign card, `top` pixels down the frame's document: under a pinned header, with the frame's scroll margin over it. */
export function scrollToSign(frame: HTMLIFrameElement, top: number): void {
  const margin = pinnedHeader() + (Number.parseFloat(getComputedStyle(frame).scrollMarginTop) || 0)
  scrollTo({ left: scrollX, top: frame.getBoundingClientRect().top + scrollY + top - margin, behavior: 'instant' })
}

/** Answer the full-screen messages of the petition frames on this page. Call once. */
export function initFullScreen(): void {
  /** The frame that has the window, and what to put back. */
  let open: { frame: HTMLIFrameElement; height: string; left: number; top: number } | null = null
  /** A frame whose overlay was open when the page was left, to load afresh if the page comes back as it was. */
  let left: HTMLIFrameElement | null = null

  const start = (frame: HTMLIFrameElement): void => {
    if (open) return
    open = { frame, height: frame.style.height, left: scrollX, top: scrollY }
    // The frame's place in the page stays its size, so nothing under it moves.
    const place = frame.parentElement
    if (place) place.style.minHeight = `${place.getBoundingClientRect().height}px`
    frame.setAttribute(FULL_SCREEN_ATTRIBUTE, '')
  }

  const end = (signTop: number | null = null): void => {
    if (!open) return
    const { frame, height, left, top } = open
    open = null
    frame.removeAttribute(FULL_SCREEN_ATTRIBUTE)
    // Heights the frame reported meanwhile were of the page behind its overlay.
    frame.style.height = height
    frame.parentElement?.style.removeProperty('min-height')
    scrollTo({ left, top, behavior: 'instant' })
    if (signTop !== null) scrollToSign(frame, signTop)
  }

  addEventListener('message', (event) => {
    const news = fullScreenNews(event.data)
    if (!news) return
    for (const frame of document.querySelectorAll<HTMLIFrameElement>('iframe[data-bg-embed]')) {
      if (event.source !== frame.contentWindow) continue
      if (event.origin !== answeredOrigin(frame)) return
      if (news.on) start(frame)
      else if (open?.frame === frame) end(news.to === 'sign' ? news.top : null)
      return
    }
  })

  // A key pressed on the page does not reach the frame, which closes its overlay itself and says so.
  addEventListener('keydown', (event) => {
    const origin = event.key === 'Escape' && open ? answeredOrigin(open.frame) : null
    if (origin) open?.frame.contentWindow?.postMessage({ type: 'givegold:fullscreen', on: false }, origin)
  })

  // A frame that loads another document has no overlay open any more. `load` does not bubble: capture.
  document.addEventListener('load', (event) => event.target === open?.frame && end(), true)

  // A page left with the map open is put back before the browser may keep it;
  // one it kept still has the overlay open inside the frame, so that loads again.
  addEventListener('pagehide', () => {
    left = open?.frame ?? null
    end()
  })
  addEventListener('pageshow', (event) => {
    if (event.persisted) left?.contentWindow?.location.replace(left.src)
    left = null
  })
}
