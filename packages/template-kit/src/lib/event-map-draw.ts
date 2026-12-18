// The event page's map (board C6), drawn by the kit's map (src/lib/map-draw.ts:
// MapLibre GL over OpenFreeMap, page scrolling never caught, the credit that
// folds, light and dark): the venue's pin in the brand's accent, at street
// level. This module is the lazy part of EventMap.astro, loaded when the map
// nears the screen. Without WebGL the map is not drawn and the place's
// address and its OpenStreetMap link stay.

import { Marker } from 'maplibre-gl'
import { PIN, STREET_ZOOM, openMap } from './map-draw'

/** Draws the map into an EventMap figure (`data-lat`, `data-lng`, `data-label`). */
export function drawEventMap(figure: HTMLElement): void {
  const lat = Number(figure.dataset.lat)
  const lng = Number(figure.dataset.lng)
  const canvas = figure.querySelector<HTMLElement>('[data-event-map-canvas]')
  const fallback = figure.querySelector<HTMLElement>('[data-event-map-fallback]')
  if (!canvas || !Number.isFinite(lat) || !Number.isFinite(lng)) return
  const map = openMap({ figure, canvas, fallback, label: figure.dataset.label ?? 'Map', view: { center: [lng, lat], zoom: STREET_ZOOM } })
  if (!map) return
  const pin = document.createElement('span')
  pin.className = 'event-map-pin'
  pin.innerHTML = PIN
  new Marker({ element: pin, anchor: 'bottom' }).setLngLat([lng, lat]).addTo(map)
}
