// The cart, in the visitor's browser. The checkout is BackGold's, on another
// origin, so this site keeps the lines itself and hands them over:
//
// - The lines are in localStorage under `gg-cart:<org>`, in the shape
//   BackGold's checkout reads (CartLine). Nothing of them reaches this site's
//   server.
// - A link to the checkout carries them after the `#`
//   (`<checkout>#cart=<base64url JSON>`), never in the query, so no server
//   log holds an answer. The checkout takes the lines, asks BackGold for the
//   prices again (`unit_price_cents` is only for show), and takes the name,
//   the address and the card itself.
// - Following that link forgets the lines here: the checkout has them now.

export interface CartLine {
  variant_id: string
  product_slug: string
  product_name: string
  variant_name: string
  unit_price_cents: number
  quantity: number
  photo_url: string | null
  needs_shipping: boolean
  /** Answers by question: once for the order, and once for each unit. */
  answers?: { order?: Answers; units?: Answers[] }
}
export type Answers = Record<string, string | string[]>

/** What the checkout takes: this many lines, this many of one, this much JSON. */
const LINES_MAX = 50
const QUANTITY_MAX = 99
const BYTES_MAX = 64 * 1024
/** Sent on `document` when the cart changes. */
export const CART_CHANGED = 'bg-cart'

const keyOf = (org: string) => `gg-cart:${org}`

export function readCart(org: string): CartLine[] {
  try {
    const lines: unknown = JSON.parse(localStorage.getItem(keyOf(org)) ?? '[]')
    return Array.isArray(lines) ? lines : []
  } catch {
    return []
  }
}

/** Adds a line, or adds to the one its item already has. `full` past what the checkout takes, `blocked` when the browser keeps nothing. */
export function addToCart(org: string, line: CartLine): 'added' | 'full' | 'blocked' {
  const lines = readCart(org)
  const had = lines.find((l) => l.variant_id === line.variant_id)
  if (had) {
    had.quantity += line.quantity
    if (had.answers || line.answers) {
      had.answers = { order: line.answers?.order ?? had.answers?.order, units: [...(had.answers?.units ?? []), ...(line.answers?.units ?? [])] }
    }
  } else {
    lines.push(line)
  }
  const json = JSON.stringify(lines)
  if (lines.length > LINES_MAX || (had ?? line).quantity > QUANTITY_MAX || new TextEncoder().encode(json).length > BYTES_MAX) return 'full'
  try {
    localStorage.setItem(keyOf(org), json)
  } catch {
    return 'blocked'
  }
  document.dispatchEvent(new CustomEvent(CART_CHANGED))
  return 'added'
}

/** Empties the cart. The caller sends CART_CHANGED when it is ready for the links to be drawn again. */
export function forgetCart(org: string): void {
  try {
    localStorage.removeItem(keyOf(org))
  } catch {}
}

export const cartCount = (org: string): number => readCart(org).reduce((n, line) => n + (Number(line?.quantity) || 0), 0)

/** The checkout's address with the lines in its fragment; the bare address when there are none. */
export function checkoutHref(org: string, checkout: string): string {
  const lines = readCart(org)
  if (lines.length === 0) return checkout
  const binary = Array.from(new TextEncoder().encode(JSON.stringify(lines)), (byte) => String.fromCharCode(byte)).join('')
  return `${checkout}#cart=${btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`
}
