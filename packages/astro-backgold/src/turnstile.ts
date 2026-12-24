// `@backgold/astro/turnstile`: BackGold's bot check for a form a site draws
// itself, in the visitor's browser. Some of BackGold's public write routes ask
// for a Cloudflare Turnstile token where the api runs one (the follow route
// of a bill's page does: `bill.follow.turnstile`). The widget is never drawn
// on the site: it lives on one page of the api's origin, `challenge_url`,
// which the site frames and which posts the token back to the page that
// framed it. This module is that frame and its messages, as BackGold's own
// pages run them.
//
//   const gate = mountTurnstile(slot, { challengeUrl, action: 'bill_follow' })
//   const token = gate ? await gate.token() : ''   // '' is "send without one"
//   // send the form with `turnstile_token: token` when it is not ''
//   gate?.reset()                                  // after a refused submit
//
// The address framed is `challenge_url?action=<the route's action>&theme=
// <light|dark>&origin=<this page's origin>`. The frame starts with no height
// and takes the height the challenge page reports, so a check that needs no
// click takes no room and one that does gets it; while it has a height the
// slot carries `data-turnstile-shown`, for the form's own spacing.
//
// Messages from the frame, each `{ type }`: `gg:turnstile:token` with
// `token`, `gg:turnstile:expired` (the token held is dead; another is
// coming), `gg:turnstile:error` (the check failed) and `gg:turnstile:size`
// with `height`. To the frame: `gg:turnstile:reset`, for a fresh token.
//
// A message counts only when its origin is the challenge page's AND its
// source is this frame's own window: other frames on the page can post to
// it, and a frame that has gone elsewhere keeps its window. What goes to the
// frame is addressed to the challenge page's origin, never `*`.
//
// A token is spent by one request, so a refused submit resets the frame
// before the next try. A submit waits at most TURNSTILE_WAIT_MS for a token
// and then goes without one: the api's refusal is an answer the form can
// show, and a form that never sends is not.

/** How long a submit waits for a token before it goes without one. */
export const TURNSTILE_WAIT_MS = 8000

const TOKEN = 'gg:turnstile:token'
const EXPIRED = 'gg:turnstile:expired'
const ERROR = 'gg:turnstile:error'
const SIZE = 'gg:turnstile:size'
const RESET = 'gg:turnstile:reset'

/** What the challenge page says to the page that framed it. */
export type TurnstileMessage = { type: 'token'; token: string } | { type: 'expired' } | { type: 'error' } | { type: 'size'; height: number }

/** A message the challenge page sends, read from `event.data`; null for anything else, which is ignored. */
export function parseTurnstileMessage(data: unknown): TurnstileMessage | null {
  if (data === null || typeof data !== 'object') return null
  const message = data as { type?: unknown; token?: unknown; height?: unknown }
  switch (message.type) {
    case TOKEN:
      return typeof message.token === 'string' && message.token !== '' ? { type: 'token', token: message.token } : null
    case EXPIRED:
      return { type: 'expired' }
    case ERROR:
      return { type: 'error' }
    case SIZE:
      return typeof message.height === 'number' && Number.isFinite(message.height) && message.height >= 0 ? { type: 'size', height: message.height } : null
    default:
      return null
  }
}

/**
 * The challenge page's address for one form: `challengeUrl` with the three
 * parameters as its whole query. Null when `challengeUrl` is not an absolute
 * http(s) address: the origin checks are made against it, and no other
 * scheme has an origin to check.
 */
export function turnstileFrameSrc(challengeUrl: string, params: { action: string; theme: 'light' | 'dark'; origin: string }): string | null {
  let url: URL
  try {
    url = new URL(challengeUrl)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  url.search = new URLSearchParams({ action: params.action, theme: params.theme, origin: params.origin }).toString()
  url.hash = ''
  return url.toString()
}

/** The token a form is waiting on, apart from the frame that mints it. */
export interface TurnstileTokens {
  /** Takes a message from the challenge page (a `size` changes nothing here). */
  accept(message: TurnstileMessage): void
  /** The token held, else the next one to arrive; '' when the check failed, or after `waitMs` with none. */
  token(): Promise<string>
  /** Forgets the token held, spent or not, and waits for a fresh one. */
  reset(): void
}

/**
 * Holds the current token and whoever waits for one. A check that reported
 * an error answers '' at once until a token arrives or `reset` is called: a
 * failed check does not mint a token for being waited on longer.
 */
export function turnstileTokens(waitMs: number = TURNSTILE_WAIT_MS): TurnstileTokens {
  let current = ''
  let failed = false
  let waiting: ((token: string) => void)[] = []
  const settle = (token: string): void => {
    const all = waiting
    waiting = []
    for (const resolve of all) resolve(token)
  }
  return {
    accept(message) {
      if (message.type === 'token') {
        current = message.token
        failed = false
        settle(current)
      } else if (message.type === 'expired') {
        current = ''
      } else if (message.type === 'error') {
        current = ''
        failed = true
        settle('')
      }
    },
    token() {
      if (current) return Promise.resolve(current)
      if (failed) return Promise.resolve('')
      return new Promise<string>((resolve) => {
        waiting.push(resolve)
        setTimeout(() => resolve(current), waitMs)
      })
    },
    reset() {
      current = ''
      failed = false
    },
  }
}

/** A form's hold on its bot check. */
export interface TurnstileGate {
  /** The token to send with the next submit; '' to send without one (the check failed, or gave none in TURNSTILE_WAIT_MS). */
  token(): Promise<string>
  /** After a refused submit: drops the token, which that request spent, and asks the frame for another. */
  reset(): void
  /** Takes the frame out and stops listening, once the form is done with. */
  destroy(): void
}

/** `rgb(r g b)` or `rgba(r, g, b, a)` as its three channels; null for a color that paints nothing. */
function channels(color: string): [number, number, number] | null {
  const parts = color.match(/[\d.]+/g)
  if (!parts || parts.length < 3) return null
  if (parts.length > 3 && Number(parts[3]) === 0) return null
  return [Number(parts[0]), Number(parts[1]), Number(parts[2])]
}

/** True when the first background painted behind `el` is a dark one, by its relative luminance. */
function onDarkGround(el: HTMLElement): boolean {
  const view = el.ownerDocument.defaultView
  if (!view) return false
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const rgb = channels(view.getComputedStyle(node).backgroundColor)
    if (!rgb) continue
    const [r, g, b] = rgb.map((channel) => {
      const c = channel / 255
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    }) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.4
  }
  return false
}

/**
 * Frames the challenge page inside `slot` (an empty element of the form) and
 * returns the form's gate. Null, with nothing added to the page, when
 * `challengeUrl` is blank or not an http(s) address: there is no check to
 * run, and the form sends without a token.
 *
 * `action` names the route the token is for (`bill_follow`): the api signs it
 * into the token and the route takes no other. The widget draws light or
 * dark by the ground the slot sits on.
 */
export function mountTurnstile(slot: HTMLElement, options: { challengeUrl: string | null | undefined; action: string }): TurnstileGate | null {
  const doc = slot.ownerDocument
  const view = doc.defaultView
  const challengeUrl = (options.challengeUrl ?? '').trim()
  if (!view || !challengeUrl) return null
  const src = turnstileFrameSrc(challengeUrl, { action: options.action, theme: onDarkGround(slot) ? 'dark' : 'light', origin: view.location.origin })
  if (!src) return null
  const challengeOrigin = new URL(src).origin

  const frame = doc.createElement('iframe')
  frame.title = 'Verification'
  frame.setAttribute('style', 'display:block;width:100%;max-width:100%;height:0;border:0')
  frame.src = src
  slot.appendChild(frame)

  const tokens = turnstileTokens()
  const onMessage = (event: MessageEvent): void => {
    if (event.origin !== challengeOrigin || event.source !== frame.contentWindow) return
    const message = parseTurnstileMessage(event.data)
    if (!message) return
    if (message.type === 'size') {
      frame.style.height = `${message.height}px`
      slot.toggleAttribute('data-turnstile-shown', message.height > 0)
    } else tokens.accept(message)
  }
  view.addEventListener('message', onMessage)

  return {
    token: () => tokens.token(),
    reset() {
      tokens.reset()
      frame.contentWindow?.postMessage({ type: RESET }, challengeOrigin)
    },
    destroy() {
      view.removeEventListener('message', onMessage)
      frame.remove()
    },
  }
}
