// A Hero headline as this template's own layouts set it.

export interface HeadlineParts {
  /** Every word but the last, with the space after them; the whole headline when it is one word. */
  lead: string
  /** The last word, which the layout sets in the accent; null when the headline is one word. */
  last: string | null
  /** Past 40 characters: the layout sets it a size smaller. */
  long: boolean
}

export function headlineParts(headline: string | null): HeadlineParts | null {
  const words = headline?.trim()
  if (!words) return null
  const split = /^(.*\s)(\S+)$/su.exec(words)
  return { lead: split?.[1] ?? words, last: split?.[2] ?? null, long: [...words].length > 40 }
}
