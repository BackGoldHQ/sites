import { GUEST_CLAIM_COOKIE } from '@backgold/content'

// `bg_guest`: a guest's claimed pass, set by BackGold on the organization's
// own host (HttpOnly; page script never sees it). It is no visitor and opens
// nothing on the site. A first-party site sends it to the api in one place
// only, the read of the event an address draws (`locals.backgold.eventReads`,
// X-BackGold-Guest-Pass), whose answer then names the guest to the event's
// frame (`frame_guest`). It is never logged, stored or rendered.

export const GUEST_PASS_COOKIE = GUEST_CLAIM_COOKIE
/** A pass as a header carries it (the client's own check): printable ASCII, no space. */
const GUEST_PASS = /^[\x21-\x7E]{1,4096}$/

interface CookieReader {
  get(key: string): { value: string } | undefined
}

/** The request's claimed pass when it carries one the client will send; null otherwise. */
export function readGuestPass(cookies: CookieReader): string | null {
  const value = cookies.get(GUEST_PASS_COOKIE)?.value
  return value !== undefined && GUEST_PASS.test(value) ? value : null
}
