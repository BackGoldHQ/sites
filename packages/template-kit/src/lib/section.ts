// Reading a section from the Content API: its rows, media and links, each
// address already checked.

import type { Entry, Section } from '@backgold/content'
import { relFor, safeHref, safeSrc } from '@backgold/astro/server'
import { text } from './format'

export type Row = Record<string, unknown>

/** `data.items` rows that are objects. */
export function rows(section: Section): Row[] {
  return (section.data?.items ?? []).filter((item): item is Row => !!item && typeof item === 'object' && !Array.isArray(item))
}

/** An array field of a row, as rows. */
export function nested(row: Row, key: string): Row[] {
  const value = row[key]
  return Array.isArray(value) ? value.filter((item): item is Row => !!item && typeof item === 'object' && !Array.isArray(item)) : []
}

export interface Media {
  url: string
  alt: string
}

/** The first of `keys` the section has media for, with a safe address. */
export function media(section: Section, ...keys: string[]): Media | null {
  for (const key of keys) {
    const m = section.media?.[key]
    const url = m ? safeSrc(m.url) : null
    if (url) return { url, alt: typeof m?.alt === 'string' ? m.alt : '' }
  }
  return null
}

/**
 * A Hero's or an About's photo treatment (`options.photoStyle`), as
 * BackGold's own blocks read it: 'photo' (the default) crops the picture to
 * fill its frame; 'badge' and 'plain' show the whole picture (a logo, an
 * illustration), on the frame's surface or on nothing.
 */
export function photoStyleOf(section: Section): 'photo' | 'badge' | 'plain' {
  const style = section.options?.photoStyle
  return style === 'badge' || style === 'plain' ? style : 'photo'
}

/**
 * A Hero's photo: the first of `keys` the section has media for, its alt text
 * the section's `copy.imageAlt` (empty when the section has none).
 */
export function heroPhoto(section: Section, ...keys: string[]): Media | null {
  const m = media(section, ...keys)
  return m ? { url: m.url, alt: text(section.copy.imageAlt) ?? '' } : null
}

export interface Link {
  label: string
  href: string
  rel: 'noopener' | undefined
}

/** A link with a label and a safe address, or null. */
export function linkOf(label: unknown, href: unknown): Link | null {
  const name = text(label)
  const safe = safeHref(href, { anchors: true })
  return name && safe ? { label: name, href: safe, rel: relFor(safe) } : null
}

/** The section's links, unsafe ones left out. */
export function links(section: Section): Link[] {
  return (section.links ?? []).map((l) => linkOf(l.label, l.url)).filter((l): l is Link => l !== null)
}

/** A card for an entry: what EntryCard shows. */
export interface Card {
  title: string
  href: string | null
  summary: string | null
  image: Media | null
  /** The entry's category, drawn as a chip: a `category` term first, else its first term. */
  category: string | null
  date: string | null
  /** What the card says under its summary, before the day it was published. */
  meta: string | null
}

export function entryCard(entry: Entry): Card {
  const image = entry.hero ? safeSrc(entry.hero.url) : null
  const category = entry.terms.find((t) => t.taxonomy === 'category') ?? entry.terms[0]
  return {
    title: entry.title,
    href: entry.url ? safeHref(entry.url) : null,
    summary: entry.summary,
    image: image ? { url: image, alt: '' } : null,
    category: category?.label ?? null,
    date: entry.publish_at,
    meta: null,
  }
}

/** A page opens with a Hero that has a headline: that headline is its <h1>, and the Hero leads the page. */
export function leadsWithHero(sections: Section[]): boolean {
  const first = sections[0]
  return first?.type === 'Hero' && text(first.copy.headline) !== null
}

/** The grounds a section's band can be; any other value is drawn on its fallback. */
const BANDS = ['plain', 'tint', 'panel', 'wash', 'contrast']
const BLEEDS = ['full', 'contained']

/** packages/site urls.ts SAFE_ANCHOR_ID_RE: what the hosted renderer accepts as a section's id. */
const SAFE_ANCHOR_ID = /^[A-Za-z][A-Za-z0-9_-]{0,40}$/

/** The band a section is drawn on: its own when it is one of the bands, else `fallback`. */
export const bandOf = (section: Pick<Section, 'band'>, fallback = 'plain'): string => (BANDS.includes(section.band) ? section.band : fallback)

/** How wide a section's band runs: its own when it is `full` or `contained`, else `full`. */
export const bleedOf = (section: Pick<Section, 'bleed'>): string => (BLEEDS.includes(section.bleed) ? section.bleed : 'full')

/** A section's anchor id (`options.anchorId`) when the renderer would accept it, else undefined. */
export function anchorIdOf(section: Pick<Section, 'options'>): string | undefined {
  const anchorId = section.options?.anchorId
  return typeof anchorId === 'string' && SAFE_ANCHOR_ID.test(anchorId) ? anchorId : undefined
}
