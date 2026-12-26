// The sizes Hero · tag and Hero · shop_front set their lettering at.

/** The most characters a headline is set at full size with. */
const FULL_SIZE = 40

export const isLongSign = (headline: string): boolean => headline.trim().length > FULL_SIZE

/**
 * The largest size a business's name fits its tag or its shop window at, in
 * hundredths of the lettering's width (`cqi`): its longest word on one line,
 * and the whole name in a space about as tall as it is wide.
 */
export function nameSize(name: string): number {
  const whole = name.trim()
  const longest = Math.max(1, ...whole.split(/\s+/).map((word) => word.length))
  return Math.round(10 * Math.min(160 / longest, 105 / Math.sqrt(Math.max(1, whole.length)))) / 10
}
