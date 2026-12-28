// Where the sign card is in a petition's frame, for a button on the page that
// leads to it. The page cannot see into the frame; BackGold's frame says, once
// it has loaded and whenever either number changes:
//
//   { type: 'givegold:sign-card', top: 740, height: 612 }
//
// in pixels, `top` down the frame's own document. A layout with no sign card
// says nothing.

export interface SignCard {
  top: number
  height: number
}

/** The card a message places, or null when it is not such a message. */
export function signCardOf(data: unknown): SignCard | null {
  if (!data || typeof data !== 'object') return null
  const { type, top, height } = data as Record<string, unknown>
  const size = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
  return type === 'givegold:sign-card' && size(top) && size(height) ? { top, height } : null
}

/** How much of the card counts as seeing it: its heading and its count. */
const SEEN = 120

/** Whether the card is on screen: `frameTop` is the frame's top in the window, `foot` where the clear part of the window ends. */
export function signCardInView(card: SignCard, frameTop: number, foot: number): boolean {
  const top = frameTop + card.top
  return Math.min(top + card.height, foot) - Math.max(top, 0) >= Math.min(SEEN, card.height)
}
