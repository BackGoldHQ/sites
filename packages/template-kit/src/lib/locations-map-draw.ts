// The Locations section's map, drawn by the kit's map (src/lib/map-draw.ts:
// MapLibre GL over OpenFreeMap, page scrolling never caught, the credit that
// folds, light and dark): a numbered pin in the brand's accent for each place
// the list numbers, the map fitted to them with room around them (one place
// at street level). Each pin is a button named by its place: pressing it
// marks the place's row and takes focus there, scrolled into view. Once the
// map has drawn, each row's number is a button too, which brings the map
// into view and moves it to the row's pin, marking both. With reduced motion
// asked for, the map jumps and the page scrolls without easing. This module
// is the lazy part of Locations/index.astro, loaded when the map nears the
// screen; without WebGL the map is not drawn and the list carries every place.

import { LngLatBounds, Marker, type Map as MapLibreMap } from 'maplibre-gl'
import { STREET_ZOOM, openMap } from './map-draw'

/** The numbered pin: the kit's teardrop with room in its head for the number. */
const PIN =
  '<svg viewBox="0 0 32 42" aria-hidden="true" focusable="false"><path d="M16 41s14-13.2 14-24.5A14 14 0 0 0 2 16.5C2 27.8 16 41 16 41z"/><circle cx="16" cy="16.5" r="9.5"/></svg>'
/** Room around the pins when the map fits them, in pixels: more at the top, where a pin stands above its place. */
const PADDING = { top: 56, right: 40, bottom: 24, left: 40 }

interface Pinned {
  n: number
  lat: number
  lng: number
  row: HTMLElement
  pin: HTMLButtonElement
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Draws the map into a Locations figure; its places are the numbered rows (`data-n`, `data-lat`, `data-lng`, `data-name`) of the section around it. */
export function drawLocationsMap(figure: HTMLElement): void {
  const root = figure.closest<HTMLElement>('[data-locations]')
  const canvas = figure.querySelector<HTMLElement>('[data-locations-canvas]')
  const fallback = figure.querySelector<HTMLElement>('[data-locations-fallback]')
  if (!root || !canvas) return
  const places = [...root.querySelectorAll<HTMLElement>('[data-locations-row][data-n]')].flatMap((row) => {
    const n = Number(row.dataset.n)
    const lat = Number(row.dataset.lat)
    const lng = Number(row.dataset.lng)
    return Number.isFinite(n) && Number.isFinite(lat) && Number.isFinite(lng) ? [{ n, lat, lng, row }] : []
  })
  if (places.length === 0) return
  const bounds = new LngLatBounds()
  for (const p of places) bounds.extend([p.lng, p.lat])
  const map = openMap({
    figure,
    canvas,
    fallback,
    label: figure.dataset.label ?? 'Map',
    view: places.length === 1 ? { center: [places[0]!.lng, places[0]!.lat], zoom: STREET_ZOOM } : { bounds, padding: PADDING, maxZoom: STREET_ZOOM },
  })
  if (!map) return

  const pinned: Pinned[] = places.map((p) => {
    const pin = document.createElement('button')
    pin.type = 'button'
    pin.className = 'locations-pin'
    pin.innerHTML = `${PIN}<span aria-hidden="true">${p.n}</span>`
    pin.setAttribute('aria-label', p.row.dataset.name ?? String(p.n))
    new Marker({ element: pin, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(map)
    return { ...p, pin }
  })

  const mark = (chosen: Pinned) => {
    for (const p of pinned) {
      p.row.toggleAttribute('data-current', p === chosen)
      p.pin.toggleAttribute('data-current', p === chosen)
    }
  }
  for (const p of pinned) {
    p.pin.addEventListener('click', () => {
      mark(p)
      p.row.focus({ preventScroll: true })
      p.row.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
    })
  }

  map.once('load', () => {
    for (const p of pinned) {
      const fly = p.row.querySelector<HTMLButtonElement>('[data-locations-fly]')
      const still = p.row.querySelector<HTMLElement>('[data-locations-num]')
      if (!fly) continue
      fly.hidden = false
      if (still) still.hidden = true
      fly.addEventListener('click', () => {
        mark(p)
        figure.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
        moveTo(map, p)
      })
    }
  })
}

/** Centers the map on a pin at street level or closer: flown, or jumped to under reduced motion. */
function moveTo(map: MapLibreMap, p: Pinned): void {
  const to = { center: [p.lng, p.lat] as [number, number], zoom: Math.max(map.getZoom(), STREET_ZOOM) }
  if (calm()) map.jumpTo(to)
  else map.flyTo({ ...to, essential: false })
}
