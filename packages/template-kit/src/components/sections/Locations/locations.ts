// A Locations section's places as its layout draws them: the venue of the
// event the site is bound to first (when `options.showVenue` asks for it,
// venuePlace), then the authored rows (`data.items`) in order, each with its
// `name`, `label` ("Headquarters hotel"), its one-line address (`location`;
// the Content API sends no row key that names an address), `note`, one link
// (`linkLabel` → `href`, "Visit website" when it has no words), its `lat`
// and `lng`, and where "Get directions" leads. A row with neither a name nor
// an address is not a place. Each place with coordinates gets the next
// number, its pin's on the map; a place without them is listed unnumbered.

import type { Section } from '@backgold/content'
import { safeHref } from '@backgold/astro/server'
import type { EventDetail } from '../../../lib/events'
import { text } from '../../../lib/format'
import { linkOf, rows, type Link } from '../../../lib/section'

export interface Place {
  /** Its pin's number; null for a place with no coordinates. */
  n: number | null
  name: string
  label: string | null
  address: string | null
  note: string | null
  link: Link | null
  /** Where "Get directions" leads; null draws none. */
  directions: string | null
  lat: number | null
  lng: number | null
}

/** The words a place's link wears when its row gives none. */
const LINK_LABEL = 'Visit website'

/** A latitude and longitude that place a pin: both finite and on the globe. */
function coordinates(lat: unknown, lng: unknown): { lat: number; lng: number } | null {
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}

/**
 * Directions to a place on Google Maps, as BackGold writes an event's
 * (`mapDirectionsUrl` in the platform's shared package): to its coordinates
 * when it has them, else to its address; null with neither.
 */
export function directionsHref(at: { lat: number; lng: number } | null, address: string | null): string | null {
  const destination = at ? `${at.lat},${at.lng}` : address?.trim()
  return destination ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}` : null
}

/**
 * The bound event's venue as the first place, labeled "Venue": its place
 * (the venue, else the location) and the venue's address, its pin and the
 * event's own directions link. An online event's venue, when it names one,
 * is listed with no pin, and its location (a meeting link's name) is not a
 * place. Null for an event with neither coordinates nor a place; with
 * coordinates and no place, it is named by the event's title.
 */
export function venuePlace(event: EventDetail): Omit<Place, 'n'> | null {
  const at = event.is_virtual ? null : coordinates(event.lat, event.lng)
  const place = event.is_virtual ? event.venue : (event.venue ?? event.location)
  if (!at && !place) return null
  return {
    name: place ?? event.title,
    label: 'Venue',
    address: event.venue ? event.address : null,
    note: null,
    link: null,
    directions: safeHref(event.directions_url),
    lat: at?.lat ?? null,
    lng: at?.lng ?? null,
  }
}

/** The section's places, the venue first when given, each numbered when it has a pin. */
export function placesOf(section: Section, venue: Omit<Place, 'n'> | null): Place[] {
  const authored = rows(section).flatMap((row): Omit<Place, 'n'>[] => {
    const address = text(row.location)?.trim() ?? null
    const name = text(row.name)?.trim() ?? address
    if (!name) return []
    const at = coordinates(row.lat, row.lng)
    return [
      {
        name,
        label: text(row.label)?.trim() ?? null,
        address: name === address ? null : address,
        note: text(row.note)?.trim() ?? null,
        link: linkOf(text(row.linkLabel)?.trim() ?? LINK_LABEL, row.href),
        directions: directionsHref(at, address),
        lat: at?.lat ?? null,
        lng: at?.lng ?? null,
      },
    ]
  })
  let pins = 0
  return [...(venue ? [venue] : []), ...authored].map((place) => ({ ...place, n: place.lat !== null && place.lng !== null ? ++pins : null }))
}

/**
 * Where the map's no-script view links on OpenStreetMap: the one place at
 * street level, or the middle of several at the zoom that holds them in a
 * window about 800 pixels across.
 */
export function openStreetMapHref(placed: { lat: number; lng: number }[]): string | null {
  if (placed.length === 0) return null
  const lats = placed.map((p) => p.lat)
  const lngs = placed.map((p) => p.lng)
  const lat = (Math.min(...lats) + Math.max(...lats)) / 2
  const lng = (Math.min(...lngs) + Math.max(...lngs)) / 2
  const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs))
  const zoom = span > 0 ? Math.max(3, Math.min(17, Math.floor(Math.log2(1125 / span)))) : 17
  const at = `${lat.toFixed(5)}/${lng.toFixed(5)}`
  return placed.length === 1
    ? `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lng.toFixed(5)}#map=${zoom}/${at}`
    : `https://www.openstreetmap.org/#map=${zoom}/${at}`
}
