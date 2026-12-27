// A path on the site itself, as a section's options or a frame's address name
// one: the petition's page a landing's button opens (`signPath`, sent to
// BackGold's frame as `sign_path`). The api checks the same rule
// (`isSitePath`) before it follows one.

import type { Section } from '@backgold/content'

/** The longest path the frame takes. */
const SITE_PATH_MAX = 300

/**
 * Whether `value` is a path on this site and nothing that could name another
 * host: exactly one leading `/`, then no backslash (a browser reads `/\x` as
 * `//x`), no whitespace and no control character (a browser drops a tab or a
 * line break, so `/<tab>/x` is `//x` too), at most 300 characters.
 */
export function isSitePath(value: unknown): value is string {
  return typeof value === 'string' && value.length <= SITE_PATH_MAX && /^\/(?!\/)[^\\\s\p{Cc}]*$/u.test(value)
}

/** The page a Petition's landing opens to sign on, from the section's `signPath`; null when it names none. */
export function signPathOf(section: Section): string | null {
  const path = section.options?.signPath
  return isSitePath(path) ? path : null
}
