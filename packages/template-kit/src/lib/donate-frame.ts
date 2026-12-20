// A Donate frame's share of the page's address. A link to a site's Donate
// page carries what the gift starts with: QuickDonate's amounts link to
// `/donate?amount=25`, a donate place that opens a page links to
// `<page>?place=<slug>`, a mailer's link carries its `utm_*` names. The frame
// (sections/modules/ModuleFrame.astro) copies those names from the page's
// address into its own, as BackGold's hosted Donate page copies them into its
// checkout frame; the checkout inside the frame reads and checks its own
// address, so a name not copied never reaches it.
//
// The edge cache keys a page by its path alone (with a list's `cursor` and
// `q`), so a page that draws a Donate frame says it reads these names
// (READS_QUERY_HEADER): its stored copy is never served to a request that
// carries one, and that request's render is `no-store` (catch-all.astro).

import type { Areas, Section } from '@backgold/content'

/** The section types that draw BackGold's donate checkout in a frame. */
const DONATE_FRAME_TYPES = new Set(['Donate', 'QuickDonate'])

/**
 * The names the hosted Donate page copies (the platform's
 * DONATE_DOOR_PASSTHROUGH_KEYS, its five `utm_*` included) and the donate
 * place's `place`. Every other `utm_*` name is copied too (UTM_PREFIX).
 */
const DONATE_QUERY_NAMES = ['amount', 'frequency', 'fund', 'email', 'ref', 'place', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
const UTM_PREFIX = 'utm_'

/** The value of the page's READS_QUERY_HEADER when it draws a Donate frame. */
export const DONATE_READS_QUERY = [...DONATE_QUERY_NAMES, `${UTM_PREFIX}*`].join(',')

function isDonateName(name: string): boolean {
  return DONATE_QUERY_NAMES.includes(name) || name.startsWith(UTM_PREFIX)
}

/** Whether a frame of this module type takes the page's donate names. */
export function isDonateFrame(type: string): boolean {
  return DONATE_FRAME_TYPES.has(type)
}

/**
 * The frame's address with the page's donate names added: each name's first
 * value, when it is not empty and the address does not already carry that
 * name (BackGold's own wins).
 */
export function withDonateQuery(frame: URL, page: URLSearchParams): void {
  for (const [name, value] of page) {
    if (value && isDonateName(name) && !frame.searchParams.has(name)) frame.searchParams.set(name, value)
  }
}

/** Whether the page's address carries a donate name with a value. */
export function carriesDonateQuery(page: URLSearchParams): boolean {
  for (const [name, value] of page) if (value && isDonateName(name)) return true
  return false
}

/** Whether a page with these sections and areas draws a frame of a type `draws` names anywhere. */
function drawsFrame(sections: Section[], areas: Areas | null, draws: (type: string) => boolean): boolean {
  if (sections.some((s) => draws(s.type))) return true
  for (const items of Object.values(areas ?? {})) {
    for (const item of items) if (item.sections.some((s) => draws(s.type))) return true
  }
  return false
}

/** Whether a page with these sections and areas draws a Donate frame anywhere. */
export function drawsDonateFrame(sections: Section[], areas: Areas | null): boolean {
  return drawsFrame(sections, areas, isDonateFrame)
}

// ── A form frame's share of the page's address ──────────────────────────────
//
// A link to a page's form may name the choice it opens on: a site's open
// roles link to `/volunteer?pick=Phone%20Banker`, and the form's first
// Choose-one field offering that value takes it (BackGold's FormBlock frame
// reads `pick` off its own address). The frame copies the page's `pick`
// as it copies the donate names, and a page that draws a form frame says it
// reads the name (READS_QUERY_HEADER) the same way.

const FORM_FRAME_TYPES = new Set(['FormBlock'])
const PICK_NAME = 'pick'
/** The value of the page's READS_QUERY_HEADER when it draws a form frame. */
export const FORM_READS_QUERY = PICK_NAME

/** Whether a frame of this module type takes the page's `pick`. */
export function isFormFrame(type: string): boolean {
  return FORM_FRAME_TYPES.has(type)
}

/** The frame's address with the page's `pick` added, when the page carries one the address does not. */
export function withPickQuery(frame: URL, page: URLSearchParams): void {
  const pick = page.get(PICK_NAME)
  if (pick && !frame.searchParams.has(PICK_NAME)) frame.searchParams.set(PICK_NAME, pick)
}

/** Whether the page's address carries a `pick` with a value. */
export function carriesPickQuery(page: URLSearchParams): boolean {
  return !!page.get(PICK_NAME)
}

/** Whether a page with these sections and areas draws a form frame anywhere. */
export function drawsFormFrame(sections: Section[], areas: Areas | null): boolean {
  return drawsFrame(sections, areas, isFormFrame)
}

// ── An event frame's share of the page's address ─────────────────────────────
//
// BackGold's own page for an event passes the request's whole query onto the
// event's frame (the platform's renderEventPageResponse), so the confirm
// link's `?confirmed=1` ("You're confirmed"), `ref`, `utm_*` and a walk-in
// `door` token reach the RSVP. An event frame here does the same: every name
// of the page's address with a value that the frame's address does not
// already carry (BackGold's own, and the look the frame sets after it, win).
// A page that draws one says it reads every name (`*`, READS_QUERY_HEADER),
// and a request that carries any is never stored (catch-all.astro). The
// page's own `guest` is never copied: the event's frame carries a `guest`
// only from the event's read (withFrameGuest), for the guest whose claimed
// pass the request held.

const EVENT_FRAME_TYPES = new Set(['Event'])
/** The value of the page's READS_QUERY_HEADER when it is an event's page: every name. */
export const EVENT_READS_QUERY = '*'
/** The walk-in door token's name: it rides into the frame and nowhere else (catch-all.astro). */
export const DOOR_PARAM = 'door'
/** Takes the door token out of the address, keeping everything else (the platform's DOOR_STRIP_SCRIPT). */
export const DOOR_STRIP_SCRIPT =
  "(function(){var u=new URL(location.href);u.searchParams.delete('door');history.replaceState(history.state,'',u.pathname+u.search+u.hash)})()"

/** Whether a frame of this module type takes the page's whole query. */
export function isEventFrame(type: string): boolean {
  return EVENT_FRAME_TYPES.has(type)
}

/** The name the event's embed reads its guest from (the platform's renderEventPageResponse sets it the same way). */
export const GUEST_PARAM = 'guest'

/**
 * The names the kit's frame sets itself (ModuleFrame: the layout, the look,
 * the skin, a petition's `text`, `package`, sent only once the page has
 * found it in the convention's read, and `guest`, only from the event's own
 * read): never copied from the page.
 */
const FRAME_OWN_NAMES = new Set(['layout', 'look', 'look_dark', 'radius', 'font', 'skin', 'text', 'package', GUEST_PARAM])

/**
 * The guest an event's page was drawn for (catch-all.astro sets it on
 * `Astro.locals.frameGuest` from the event read's `frame_guest`): the token,
 * and the frame address BackGold sent for that event, so no other event's
 * frame on the page (an area's) carries it.
 */
export interface FrameGuest {
  iframe: string
  token: string
}

/** The frame's address with the guest's token as `guest`, when the frame is the event's own (its address as BackGold sent it is `guest.iframe`). */
export function withFrameGuest(frame: URL, sent: string, guest: FrameGuest | null | undefined): void {
  if (guest && sent === guest.iframe) frame.searchParams.set(GUEST_PARAM, guest.token)
}

/** The frame's address with every name of the page's that has a value, that the address does not carry and that the frame does not set itself, each of its values in order. */
export function withEventQuery(frame: URL, page: URLSearchParams): void {
  const own = new Set(frame.searchParams.keys())
  for (const [name, value] of page) {
    if (value && !own.has(name) && !FRAME_OWN_NAMES.has(name)) frame.searchParams.append(name, value)
  }
}

/** Whether the page's address carries any name with a value. */
export function carriesAnyQuery(page: URLSearchParams): boolean {
  for (const [, value] of page) if (value) return true
  return false
}
