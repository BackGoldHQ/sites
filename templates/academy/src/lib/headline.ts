// How the marked and press play heroes cut a headline: the part they set
// apart (under the marker, or in the accent's italic), and whether the size
// steps down for it.

/** A headline past this many characters is set a size down. */
const LONG = 40
/** So is one with a word past this many: at full size it would break inside the word. */
const LONG_WORD = 11
/** Headlines of this many words or more have their last three set apart; a shorter one its last word. */
const ENOUGH_WORDS = 5

export interface Headline {
  lead: string
  /** The words set apart: the clause after a colon, else the last words; none in a headline of one word. */
  last: string | null
  long: boolean
}

export function cutHeadline(headline: string): Headline {
  const words = headline.split(/\s+/)
  const colon = /^(.*?:\s+)(\S.*)$/su.exec(headline)
  const tail = words.length >= ENOUGH_WORDS ? /^(.*\s)(\S+\s+\S+\s+\S+)$/su : /^(.*\s)(\S+)$/su
  const split = colon ?? tail.exec(headline)
  return {
    lead: split ? split[1]! : headline,
    last: split ? split[2]! : null,
    long: headline.length > LONG || words.some((word) => word.length > LONG_WORD),
  }
}
