// The doors: the addresses BackGold prints and mails, which the kit draws in
// the site's look (src/routes/catch-all.astro, components/DoorPage.astro) from
// the Content API's surfaces, each only when nothing the organization
// published answers the address first:
//
//   /run                        the run-for-office door
//   /run/<token>                an applicant's link to the application
//   /privacy, /sms-terms        the policies
//   /complete-info/<token>      the details a donor's gift is missing
//   /volunteer/cancel/<token>   a shift confirmation's cancel link
//
// BackGold writes every word: a surface is a module to place, a notice to set
// in the site's type, or a policy's html. The api answers these addresses
// itself when the site does not, so what a status means here is the api's to
// read: a 404 with no DOOR_HEADER hands the address back to the api's own
// page, and one with it is this page, for a link that opens nothing. A failed
// read throws, as an event's does, and an error answer hands it back too.

import type { BackgoldContent } from '@backgold/content'
import type { PolicySurfaceResponse, SurfaceResponse } from '#contract/content-api'

export type DoorRoute =
  | { kind: 'run' }
  | { kind: 'application'; token: string }
  | { kind: 'policy'; policy: 'privacy' | 'sms-terms' }
  | { kind: 'complete-info'; token: string }
  | { kind: 'volunteer-cancel'; token: string }

/** A door as its page draws it. */
export interface Door {
  kind: DoorRoute['kind']
  /** The link opens nothing: the page answers 404 under DOOR_HEADER. */
  dead: boolean
  surface: SurfaceResponse<string> | PolicySurfaceResponse
}

const TOKEN_DOOR = /^\/(run|complete-info|volunteer\/cancel)\/([^/]+)$/
const TOKEN_KINDS = { run: 'application', 'complete-info': 'complete-info', 'volunteer/cancel': 'volunteer-cancel' } as const

/** The door a path is, a trailing slash aside; null for any other path. */
export function doorRouteOf(pathname: string): DoorRoute | null {
  const path = pathname.replace(/\/+$/, '')
  if (path === '/run') return { kind: 'run' }
  if (path === '/privacy') return { kind: 'policy', policy: 'privacy' }
  if (path === '/sms-terms') return { kind: 'policy', policy: 'sms-terms' }
  const match = TOKEN_DOOR.exec(path)
  if (!match) return null
  try {
    return { kind: TOKEN_KINDS[match[1] as keyof typeof TOKEN_KINDS], token: decodeURIComponent(match[2]!) }
  } catch {
    return null
  }
}

/** The states of a link that opens nothing. */
const DEAD_STATES = ['invalid', 'inactive']

/** The door as BackGold answers it; null when it has none for this site to draw. `done`: a cancel was just sent (`?done=1`). */
export async function openDoor(client: BackgoldContent, route: DoorRoute, done: boolean): Promise<Door | null> {
  const surface = await readSurface(client, route, done)
  return surface && { kind: route.kind, dead: 'state' in surface && DEAD_STATES.includes(surface.state), surface }
}

function readSurface(client: BackgoldContent, route: DoorRoute, done: boolean): Promise<Door['surface'] | null> {
  switch (route.kind) {
    case 'run':
      return client.runSurface()
    case 'application':
      return client.runApplicationSurface(route.token)
    case 'policy':
      return client.policySurface(route.policy)
    case 'complete-info':
      return client.completeInfoSurface(route.token)
    case 'volunteer-cancel':
      return client.volunteerCancelSurface(route.token, { done })
  }
}
