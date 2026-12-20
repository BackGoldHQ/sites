// What the kit's maps share (EventMap's one pin, src/lib/event-map-draw.ts,
// and the Locations section's numbered pins, src/lib/locations-map-draw.ts),
// drawn in the browser by MapLibre GL over OpenFreeMap's vector tiles (the
// host BackGold's own maps use), with zoom buttons. Scrolling the page never
// moves a map: a wheel zooms only with Ctrl (⌘ on a Mac) held and a finger
// drags it only with two (MapLibre's cooperative gestures), and it never
// rotates or tilts. The credit, OpenFreeMap's and "© OpenStreetMap
// contributors", opens in the corner and folds to its ⓘ button after five
// seconds or the first touch of the map; the button opens it again. A map
// is drawn in the mode the page is drawn in (the palette's `color-scheme`),
// so a site pinned to light keeps a light map on a visitor's dark system,
// and it changes with the mode switch and the system where the page does.
// MapLibre's tile worker is its own file beside the module. Without WebGL no
// map is drawn and the frame's fallback stays.

import { AttributionControl, Map as MapLibreMap, NavigationControl, setWorkerUrl, type LngLatBoundsLike, type PaddingOptions } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { mapMode, type MapMode } from './map-mode'

const STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const
const OSM_CREDIT = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>'
/** The zoom a single place is shown at: its street and the blocks around it. */
export const STREET_ZOOM = 15
const CREDIT_FOLDS_AFTER_MS = 5000
/** The kit's map pin, a teardrop in the brand's accent (each map's stylesheet colors it). */
export const PIN =
  '<svg viewBox="0 0 32 42" aria-hidden="true" focusable="false"><path d="M16 41s14-13.2 14-24.5A14 14 0 0 0 2 16.5C2 27.8 16 41 16 41z"/><circle cx="16" cy="16.5" r="5.5"/></svg>'

/** The mode this page is drawn in, read from the document (lib/map-mode.ts). */
function mode(): MapMode {
  const root = document.documentElement
  return mapMode({
    colorScheme: getComputedStyle(root).colorScheme,
    chosen: root.getAttribute('data-gg-mode'),
    systemDark: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  })
}

/** Where a map opens: one place at a zoom, or the box that holds several, with room around it. */
export type MapView =
  | { center: [number, number]; zoom: number }
  | { bounds: LngLatBoundsLike; padding: PaddingOptions; maxZoom: number }

interface OpenMap {
  /** The element the map is drawn in, the frame's fallback, and the map's name. */
  figure: HTMLElement
  canvas: HTMLElement
  fallback: HTMLElement | null
  label: string
  view: MapView
}

/**
 * Draws a map into `canvas`: the frame's controls, credit and mode, the
 * fallback hidden and `data-drawn` set on `figure` once its style has loaded.
 * Null when MapLibre cannot draw (no WebGL), leaving the fallback.
 */
export function openMap({ figure, canvas, fallback, label, view }: OpenMap): MapLibreMap | null {
  setWorkerUrl(workerUrl)
  let style = mode()
  let map: MapLibreMap
  try {
    map = new MapLibreMap({
      container: canvas,
      style: STYLES[style],
      ...('bounds' in view ? { bounds: view.bounds, fitBoundsOptions: { padding: view.padding, maxZoom: view.maxZoom } } : { center: view.center, zoom: view.zoom }),
      cooperativeGestures: true,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
    })
  } catch {
    return null
  }
  map.addControl(new AttributionControl({ compact: true, customAttribution: OSM_CREDIT }), 'bottom-right')
  map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
  map.touchZoomRotate.disableRotation()
  map.keyboard.disableRotation()
  map.getCanvas().setAttribute('aria-label', label)

  // The credit folds to its button once, after a while or the first touch.
  let folded = false
  const fold = () => {
    folded = true
    figure.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
  }
  for (const type of ['pointerdown', 'wheel', 'keydown'] as const) canvas.addEventListener(type, fold, { once: true, passive: true })
  map.once('load', () => {
    if (fallback) fallback.hidden = true
    figure.dataset.drawn = ''
    if (folded) fold()
    else window.setTimeout(fold, CREDIT_FOLDS_AFTER_MS)
  })

  const follow = () => {
    const next = mode()
    if (next === style) return
    style = next
    map.setStyle(STYLES[next])
  }
  new MutationObserver(follow).observe(document.documentElement, { attributes: true, attributeFilter: ['data-gg-mode'] })
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', follow)
  return map
}
