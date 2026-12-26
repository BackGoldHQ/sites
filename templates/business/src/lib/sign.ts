// The sign headline's two lines (Hero · split, src/components/sections/Hero/
// counter.astro): a headline of exactly two whole sentences is set as two
// lines, the second in the accent ("Your floor knows what is wrong. We help
// you hear it."). Any other headline is one run, as written: a name with a
// period in it ("Dr. Vane's Dental") is never broken.

/** The words before a period that end an abbreviation, not a sentence. */
const ABBREVIATION = /(?:^|\s)(?:\p{Lu}\p{Ll}?|Mrs|Rev|Inc|Ltd|Prof|Ave|Blvd)\.$/u

export function signLines(headline: string): [string] | [string, string] {
  const whole = headline.trim()
  const parts = whole.split(/(?<=[.!?])\s+/)
  const [first, second] = parts
  if (parts.length !== 2 || !first || !second || !/[.!?]$/.test(second) || ABBREVIATION.test(first)) return [whole]
  return [first, second]
}
